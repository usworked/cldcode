# Runs the library's edge-tts wrapper through this sandbox's HTTPS proxy and CA bundle.
import os, sys, runpy, certifi, ssl
B = os.environ.get('CA_BUNDLE')
if B: certifi.where = lambda: B
import edge_tts.communicate as C
px = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
if px:
    orig = C.Communicate.__init__
    def init(self, *a, **k): k.setdefault('proxy', px); orig(self, *a, **k)
    C.Communicate.__init__ = init
sys.argv = [sys.argv[1]] + sys.argv[2:]
runpy.run_path(sys.argv[0], run_name='__main__')
