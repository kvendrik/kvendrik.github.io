#!/bin/sh
# the snow round him in full size into out/props/work/snow (picture, net), nothing in assets/ changes
cd /tmp/twb/out/place; export OUT=../props/work/snow2/
tmp/venv/bin/python build/nearfield.py && tmp/venv/bin/python build/pack.py copies nopics
