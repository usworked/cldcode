"""Beat map: the single source of timing for score and picture. 120 BPM, 4/4, 1 bar = 2 s, 30 fps (beat = 15 frames)."""
BPM = 120
BEAT = 60 / BPM
BAR = 4 * BEAT
T0 = 0.0
FPS = 30


def bar(n, beat=0.0):
    return T0 + n * BAR + beat * BEAT


OPEN = bar(0)      # night lights from orbit, title
DAWN = bar(2)      # clock: night → morning (Fajr)
VALLEY = bar(4)    # top-down Valley fragments; number card bars 6–8
NUM = bar(6)
NOON = bar(8)      # clock: noon (Dhuhr)
SPLIT = bar(9)     # Mercedes 1917 | today
WES = bar(11)      # descent onto Weslaco (Asr on the ring)
EDI = bar(14)      # descent onto Edinburg
GRID = bar(16)     # grid 1×2 → 4×4
BRAKE = bar(18)    # held chord, sunset (Maghrib)
RET = bar(20)      # night at speed (Isha)
FLASH = bar(21)    # reverse flashback
STOP = bar(22)     # 44.0 hard stop
PAGE = bar(22, .6)   # 44.3 page
CARD = bar(22, 3.2)  # 45.6 quote over the night lights
SLATE = bar(25, 1.2) # 50.6 end card
DUR = bar(27, 2)     # 55.0

# the clock (GOES loop): loop frame i = 2026-12-14 05:00Z + 10 min × i = 23:00 local (CST) on the 13th + 10 min × i
def loop_index(local_hour):
    return (local_hour + 1.0) * 6


PRAYERS = [('FAJR', 6 + 4 / 60), ('DHUHR', 12 + 29 / 60), ('ASR', 15 + 23 / 60), ('MAGHRIB', 17 + 43 / 60), ('ISHA', 18 + 51 / 60)]
