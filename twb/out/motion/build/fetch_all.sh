#!/bin/sh
# all capture files, politely: one at a time, a pause between files, a long pause after "too many requests"
cd "$(dirname "$0")/../dl" || exit 1
H=https://huggingface.co/datasets/codepawl
for n in Neutral_FW LimpLeft_FW Swat_FW Neutral_ID Neutral_TR1 Neutral_FR Swat_FR Swat_ID Swat_TR1 Rushed_FR LimpLeft_ID LimpLeft_TR1 90_17-bannanapeelslip 79_68-cold 79_96-shooting-a-gun 80_03-shooting-a-gun m-idle-neutral-04 m-gestic-talk-neutral-02 m-gestic-listen-neutral-01 m-idle-look-around-03 m-idle-shake-leg-01 m-idle-shake-arms-01 m-crouch-gestic 111_36-walk-and-carry 113_26-walk-and-carry 111_37-wave 113_27-wave 80_28-drinking-and-smoking 13_26-direct-traffic-wave Heavyset_FW Depressed_FW Stiff_FW DragLeftLeg_FW HandsInPockets_FW ArmsFolded_ID Neutral_BW Neutral_SW Swat_BW BentForward_FW 137_28-normal-wait 40_10-wait-for-bus 139_25-giving-directions m-idle-neutral-08 m-gestic-talk-relaxed-01 m-gestic-listen-relaxed-01 m-crouch-idle m-wave-02 m-idle-touch-face-02 m-take-picture m-work-table m-idle-cough-02 Rushed_FW 82_08-stand-still-casual-walk-forward 141_16-wave-hello 77_04-looking-around; do
  case $n in m-*) d=rocketbox-motions-glb;; [0-9]*) d=cmu-mocap-glb;; *) d=100style-glb;; esac
  for try in 1 2 3 4 5 6; do [ -s "$n.glb" ] && break
    if curl -sSfL --max-time 120 -o "$n.part" "$H/$d/resolve/main/engine/$n/$n.glb"; then mv "$n.part" "$n.glb"; echo "$n ok"; sleep 6; else echo "$n try $try failed"; sleep 65; fi; done; done; echo ALL
