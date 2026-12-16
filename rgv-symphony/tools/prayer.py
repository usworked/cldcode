"""Prayer times (ISNA: Fajr/Isha 15 deg, Asr shadow factor 1) for Edinburg TX, 2026-12-14. Standard astronomical formulas (NOAA/praytimes.org method)."""
import math, datetime as dt
lat, lon, tz = 26.2529, -98.1933, -6
d = dt.date(2026, 12, 14)
D = (d - dt.date(2000, 1, 1)).days + 0.5 - lon / 360 + 0.5  # approx JD offset at local noon
def sun(jd):
    g = math.radians((357.529 + 0.98560028 * jd) % 360); q = (280.459 + 0.98564736 * jd) % 360
    L = math.radians((q + 1.915 * math.sin(g) + 0.020 * math.sin(2 * g)) % 360); e = math.radians(23.439 - 0.00000036 * jd)
    RA = math.degrees(math.atan2(math.cos(e) * math.sin(L), math.cos(L))) / 15 % 24
    decl = math.asin(math.sin(e) * math.sin(L)); eqt = q / 15 - RA
    eqt = (eqt + 12) % 24 - 12
    return decl, eqt
jd = (d - dt.date(2000, 1, 1)).days - 0.5 + 0.5 - lon / 360  # J2000-based day number near noon
decl, eqt = sun(jd)
noon = 12 + tz - lon / 15 - eqt
phi = math.radians(lat)
def T(angle):  # hours from noon when sun is `angle` deg below horizon
    return math.degrees(math.acos((-math.sin(math.radians(angle)) - math.sin(phi) * math.sin(decl)) / (math.cos(phi) * math.cos(decl)))) / 15
def asr(k=1):
    a = -math.degrees(math.atan(1 / (k + math.tan(abs(phi - decl)))))
    return T(a)
r = {"fajr": noon - T(15), "sunrise": noon - T(0.833), "dhuhr": noon + 1/60, "asr": noon + asr(1), "maghrib": noon + T(0.833), "isha": noon + T(15)}
for k, v in r.items(): print(f"{k:8s} {int(v):02d}:{round(v%1*60):02d} local  ({v - tz:.3f} h UTC)")
