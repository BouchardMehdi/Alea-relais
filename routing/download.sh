#!/bin/sh
set -eu

cd /data
work=$(mktemp -d ./.download.XXXXXX)
trap 'rm -rf "$work"' EXIT

download() {
    curl --fail --silent --show-error --location --retry 3 --connect-timeout 15 --max-time 600 "$1" -o "$2"
}

if [ ! -s rennes.osm.pbf ] || [ "${1:-}" = "--refresh-osm" ]; then
    printf '%s\n' 'Téléchargement de la voirie OpenStreetMap…'
    download https://download.geofabrik.de/europe/france/bretagne-latest.osm.pbf "$work/bretagne.osm.pbf"
    osmium extract --bbox=-2.12,47.78,-1.23,48.45 --strategy=complete_ways -o "$work/rennes.osm.pbf" "$work/bretagne.osm.pbf"
    mv "$work/rennes.osm.pbf" rennes.osm.pbf
fi

printf '%s\n' 'Téléchargement des horaires GTFS STAR…'
download https://eu.ftp.opendatasoft.com/star/gtfs/GTFS_STAR_BUS_METRO_EN_COURS.zip "$work/star-gtfs.zip"
unzip -tq "$work/star-gtfs.zip"
mv "$work/star-gtfs.zip" star-gtfs.zip
