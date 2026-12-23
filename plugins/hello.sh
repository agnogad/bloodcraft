#!/bin/sh
# External native/script plugin example: args are: event command player
case "$2" in
  native) echo "Hello from a native external plugin!" ;;
  whoami) echo "Plugin sees player: $3" ;;
  *) echo "External plugin handled: $2" ;;
esac
