#!/bin/sh
set -e
for id in DemoDark DemoPaper;do
 node_modules/.bin/remotion render "$id" "../../outputs/$id.mp4" --concurrency=2 --overwrite "$@" >"../$id.log" 2>&1
done
