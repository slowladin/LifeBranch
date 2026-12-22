"""Recognize the original launcher only for archived pilot and journey evidence."""

def original_launcher(current):
    # Both hashes are LF normalized. 0.8 added optional MXC file exclusions.
    # Require the known successor before permitting its exact predecessor.
    if current['isolation.py']!='4995107e2b3e37138c89c575ad52a0b914c98228d63d80ac863ff1a6b5f748cc':
        return None
    return {**current,'isolation.py':'7fe34bff28303d69cf0ff22e783087ebc747325c98781a8536e67c30704f39a5'}
