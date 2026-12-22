"""Recognize the original launcher only for archived pilot and journey evidence."""

def original_launcher(current):
    # Both hashes are LF normalized. 0.8 added optional MXC file exclusions.
    # Require the known successor before permitting its exact predecessor.
    if current['isolation.py']!='3783db12e0e2627d5ba058dd0ba1831d827cf1cf7739a8da4978efb843a6cc77':
        return None
    return {**current,'isolation.py':'7fe34bff28303d69cf0ff22e783087ebc747325c98781a8536e67c30704f39a5'}
