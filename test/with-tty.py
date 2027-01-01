"""Give a child a controlling terminal while keeping its three standard streams."""
import errno
import os
import pty
import re
import sys

streams = [os.dup(fd) for fd in range(3)]
pid, terminal = pty.fork()
if pid == 0:
    # Keep the slave open across exec even after replacing all three streams.
    os.set_inheritable(os.dup(0), True)
    for fd, saved in enumerate(streams):
        os.dup2(saved, fd)
    os.execv(sys.argv[2], sys.argv[2:])

preview = bytearray()
answered = False
if sys.argv[1] == "early":
    os.write(terminal, b"y\n")
while True:
    try:
        block = os.read(terminal, 8192)
    except OSError as exc:
        if exc.errno != errno.EIO:
            raise
        break
    if not block:
        break
    preview.extend(block)
    prompt = re.search(rb'Type ([0-9]{4}) to send or press Enter to cancel: $', preview)
    if prompt and not answered:
        reply = sys.argv[1].encode()
        if reply == b"approve":
            reply = prompt[1] + b"\n"
        elif reply == b"early":
            reply = b"\n"
        os.write(terminal, reply)
        answered = True

_, status = os.waitpid(pid, 0)
sys.stderr.buffer.write(preview)
sys.exit(os.waitstatus_to_exitcode(status))
