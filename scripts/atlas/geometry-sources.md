# Geographic context for the illustrated atlas

The local build projects the verified target coordinates and draws the labels, masks and geographic features. ImageGen supplies one original decorative illustration for each finished page. The artwork prompts are in [art/prompts.json](art/prompts.json).

The Chengdu extract contains generalized woodland, water, river, trunk, motorway and primary road features for the study area. OpenFreeMap served OpenMapTiles vector tiles derived from OpenStreetMap. The included Chengdu geometry extract is available under the Open Database License 1.0. Credit OpenFreeMap, © OpenMapTiles and © OpenStreetMap contributors. The atlas prints attribution on the images and carries it in the source packages. [OpenFreeMap attribution](https://openfreemap.org/quick_start/) · [OpenMapTiles](https://openmaptiles.org/) · [OpenStreetMap copyright and ODbL](https://www.openstreetmap.org/copyright)

The national and regional sheets use Natural Earth 1:50m river and lake centerlines with scale rank at most five. The markers use the separately cited GeoNames administrative-seat coordinates. [Natural Earth river data](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-rivers-lake-centerlines/) · [Natural Earth public-domain terms](https://www.naturalearthdata.com/about/terms-of-use/)

To reproduce the context extract, obtain the OpenFreeMap 20261214_190122_pt tiles at zoom 10 for x 807–809 and y 419–421, preserving tile names as `10-X-Y.pbf`. Run `python context-geometry.py TILE_DIRECTORY ne_50m_rivers_lake_centerlines.zip` with pyshp, mapbox-vector-tile and Shapely. The runtime uses the checked-in images. A device never needs a tile service during study.
