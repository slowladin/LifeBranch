"""Lifetime of a private Ollama service on Windows. The Job owns only its own descendants."""
from pathlib import Path
import subprocess as sp
import time
import uuid


class Server:
    def __init__(self,cmd,*,stdout,stderr,env,creationflags):
        import win32job as job
        import win32process as process
        import win32event as event
        if not (Path(cmd[0]).name=='ollama.exe' and cmd[1:]==['serve'] and
                env['OLLAMA_HOST']=='127.0.0.1:19459' and env['OLLAMA_NO_CLOUD']=='1'
                and stdout==stderr==sp.DEVNULL):
            raise ValueError('unexpected service')
        self.job=job.CreateJobObject(None,'LifeBranch-'+uuid.uuid4().hex)
        self.jobapi,self.process,self.event=job,process,event
        self.handle=None
        self.cmd=cmd
        try:
            limits=job.QueryInformationJobObject(self.job,job.JobObjectExtendedLimitInformation)
            limits['BasicLimitInformation']['LimitFlags']|=job.JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
            job.SetInformationJobObject(self.job,job.JobObjectExtendedLimitInformation,limits)
            # Do not let the server start a runner before it is in the Job.
            self.handle,thread,self.pid,_=process.CreateProcess(cmd[0],sp.list2cmdline(cmd),
                None,None,False,creationflags|4|0x400,env,None,process.STARTUPINFO())
            try:
                job.AssignProcessToJobObject(self.job,self.handle)
                process.ResumeThread(thread)
            except BaseException:
                process.TerminateProcess(self.handle,1)
                raise
            finally:thread.Close()
        except BaseException:
            self.close()
            raise

    def poll(self):
        if self.event.WaitForSingleObject(self.handle,0)==258:return None
        return self.process.GetExitCodeProcess(self.handle)

    def terminate(self):
        self.jobapi.TerminateJobObject(self.job,1)

    kill=terminate

    def active(self):
        info=self.jobapi.QueryInformationJobObject(self.job,self.jobapi.JobObjectBasicAccountingInformation)
        return info['ActiveProcesses']

    def wait(self,timeout=10):
        end=time.monotonic()+timeout
        while self.active():
            if time.monotonic()>=end:raise sp.TimeoutExpired(self.cmd,timeout)
            time.sleep(.05)
        return self.poll()

    def close(self):
        if self.job is not None:
            self.job.Close()
            self.job=None
        if self.handle is not None:
            self.handle.Close()
            self.handle=None
