"""One optional root for the local Windows development kits, outside the project."""
from pathlib import Path
import os
HERE=Path(__file__).resolve().parent
BASE=Path(os.environ['LIFEBRANCH_KIT_ROOT']).expanduser().resolve() if os.environ.get('LIFEBRANCH_KIT_ROOT') else HERE.parents[1]
KITS=BASE/'outputs'
WORK=BASE/'work'
OC=KITS/'OpenClaw'
NODE=OC/'node-v24.24.0-win-x64'/'node.exe'
BIN=KITS/'OpenShell/OpenShell-Windows-0.1.13-x64/bin'
STATE=WORK/'os-state'
