"""Fetch the public-domain imagery the film is cut from (skips files that exist):
  - NAIP orthoimagery (USDA FSA / USGS The National Map ImageServer) at several scales: descents onto the two mosques, grid cells, Valley fragments
  - VIIRS Black Marble night lights (NASA GIBS)
  - GOES-East ABI GeoColor 25-hour loop, 10-minute steps, 2026-12-14 05:00Z → 2026-12-15 06:00Z (NASA GIBS)
Usage: python3 tools/fetch_imagery.py"""
import math, os, sys, time, urllib.request, urllib.parse, datetime as dt

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
NAIP = 'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?'
GIBS = 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?'


def get(url, path, tries=4):
    if os.path.exists(path) and os.path.getsize(path) > 10000: return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for k in range(tries):
        try:
            b = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'film-research/1.0'}), timeout=180).read()
            if len(b) > 10000:
                open(path, 'wb').write(b); print(path, flush=True); return
        except Exception as e:
            print('retry', path, e, file=sys.stderr)
        time.sleep(5 * (k + 1))
    raise SystemExit('failed: ' + path)


def naip(name, lon, lat, width_m, size=(1920, 1080)):
    h_m = width_m * size[1] / size[0]
    dlat = h_m / 2 / 111320; dlon = width_m / 2 / (111320 * math.cos(math.radians(lat)))
    q = dict(bbox=f'{lon-dlon},{lat-dlat},{lon+dlon},{lat+dlat}', bboxSR=4326, imageSR=3857, size=f'{size[0]},{size[1]}', format='jpg', f='image')
    get(NAIP + urllib.parse.urlencode(q), f'raw/naip/{name}.jpg')


# mosque sites (U.S. Census geocoder; Edinburg recentred on the domed building seen in NAIP, 62 m E / 47 m S of the address point)
SITES = {'wes': (-97.98740, 26.16994), 'edi': (-98.19266, 26.25250)}
DESCENT = [64000, 16000, 4000, 1600, 600]     # metres across the frame
VALLEY = {   # name: lon, lat, width in metres — top-down fragments of the Valley
    'river_santaana': (-98.135, 26.075, 2400), 'resaca_bro': (-97.480, 25.935, 2400), 'citrus_mission': (-98.300, 26.240, 1800),
    'causeway': (-97.205, 26.075, 4000), 'mcallen_grid': (-98.225, 26.205, 2400), 'harlingen': (-97.693, 26.191, 2000),
    'utrgv': (-98.174, 26.306, 1600), 'fields_raymondville': (-97.780, 26.470, 3000), 'rgc_river': (-98.820, 26.375, 3000),
    'weslaco_dt': (-97.990, 26.159, 1600), 'mercedes_dt': (-97.913, 26.149, 1600), 'brownsville_dt': (-97.497, 25.903, 1600),
    'spi': (-97.166, 26.105, 2400), 'exp83': (-98.190, 26.196, 2000), 'canal_donna': (-98.050, 26.170, 2000),
    'colonia_alton': (-98.310, 26.320, 1600), 'valley_wide': (-97.900, 26.200, 64000), 'mcallen_wide': (-98.230, 26.215, 9000),
}

if __name__ == '__main__':
    for s, (lon, lat) in SITES.items():
        for w in DESCENT:
            naip(f'{s}_{w}', lon, lat, w)
    for n, (lon, lat, w) in VALLEY.items():
        naip(n, lon, lat, w)
    # night lights: 2 scales, 3840×2160
    for n, (x0, y0, x1, y1) in {'bm_wide': (-102.0, 23.75, -93.8, 28.36), 'bm_mid': (-99.6, 25.17, -96.0, 27.2)}.items():
        q = dict(SERVICE='WMS', REQUEST='GetMap', VERSION='1.1.1', SRS='EPSG:4326', FORMAT='image/jpeg', WIDTH=3840, HEIGHT=2160,
                 LAYERS='VIIRS_Black_Marble', BBOX=f'{x0},{y0},{x1},{y1}', TIME='2016-01-01')
        get(GIBS + urllib.parse.urlencode(q), f'raw/goes/{n}.jpg')
    t0 = dt.datetime(2026, 12, 14, 5, 0)
    for i in range(151):
        T = (t0 + dt.timedelta(minutes=10 * i)).strftime('%Y-%m-%dT%H:%M:00Z')
        q = dict(SERVICE='WMS', REQUEST='GetMap', VERSION='1.1.1', SRS='EPSG:4326', FORMAT='image/jpeg', WIDTH=1920, HEIGHT=1080,
                 LAYERS='GOES-East_ABI_GeoColor', BBOX='-104,22.8,-92,29.55', TIME=T)
        get(GIBS + urllib.parse.urlencode(q), f'raw/goes/loop/{i:03d}.jpg')
