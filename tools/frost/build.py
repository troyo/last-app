# Builds src/data/frost.ts: the average last and first frost for places all over the US.
# Source: NOAA US Climate Normals 1991-2020, annual/seasonal by station (public domain):
#   https://noaa-normals-pds.s3.amazonaws.com/normals-annualseasonal/1991-2020/archive/
#   us-climate-normals_1991-2020_v1.0.1_annualseasonal_multivariate_by-station_c20230404.tar.gz
# Run: python3 -I tools/frost/build.py <the .tar.gz>
# "Average" is the 50% date for 32F: half of all years have their last (first) frost by then.
import csv, datetime, io, json, os, statistics, sys, tarfile

def day(text):
    """'04/18' -> day of the year, 1 to 365."""
    m, d = map(int, text.split('/'))
    return (datetime.date(2023, m, min(d, 28) if m == 2 else d)).timetuple().tm_yday

cells = {}
with tarfile.open(sys.argv[1]) as tar:
    for m in tar:
        if not m.name.endswith('.csv'):
            continue
        for row in csv.DictReader(io.TextIOWrapper(tar.extractfile(m), 'utf8')):
            last = (row.get('ANN-TMIN-PRBLST-T32FP50') or '').strip()
            first = (row.get('ANN-TMIN-PRBFST-T32FP50') or '').strip()
            nights = (row.get('ANN-TMIN-AVGNDS-LSTH032') or '').strip()
            if not last or not nights or float(nights) < 0:
                continue
            if last.startswith('-') or first.startswith('-'):
                # No date: either it (almost) never freezes, or it can freeze in any month.
                a, b = (0, 0) if float(nights) < 60 else (999, 999)
            else:
                a, b = day(last), day(first)
                if a > 300: a = 1  # a last frost "in December" is as good as none in spring
                if b < 100: b += 365  # the first frost comes after New Year
            key = (round(float(row['LATITUDE']) * 10), round(float(row['LONGITUDE']) * 10))
            cells.setdefault(key, []).append((a, b))

out = []
for (lat, lon), v in sorted(cells.items()):
    a = statistics.median_low([x[0] for x in v])
    out.append((lat, lon, a, next(x[1] for x in v if x[0] == a)))
text = ';'.join(f'{a},{-b},{c},{d}' for a, b, c, d in out)
path = os.path.join(os.path.dirname(__file__), '../../src/data/frost.ts')
with open(path, 'w') as f:
    f.write(
        '// Made by tools/frost/build.py from NOAA US Climate Normals 1991-2020. Do not edit.\n'
        '// latitude x10, west longitude x10, average last frost, average first frost (day of the\n'
        '// year; past 365 means after New Year). 0 = no frost to speak of, 999 = frost in any month.\n'
        '// prettier-ignore\n'
        f"export const FROST = '{text}';\n")
print(len(out), 'places,', len(text) // 1024, 'KB')
