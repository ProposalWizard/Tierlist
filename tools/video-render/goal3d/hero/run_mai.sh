# draws every frame of Mainoo for the film: outline only (fast) from 21.0 s, full quality from the reveal at 24.1 s. Two halves side by side.
export HERO=/home/user/Tierlist/.recordings/goal3d/hero_mai/; cd /home/user/Tierlist/tools/video-render/goal3d; q(){ seq -s, $1 $2; }
[ "$1" = mask ] && { /home/user/Tierlist/.recordings/blender/blender -b -P hero/scene.py -- /home/user/Tierlist/.recordings/goal3d/hero_mai/r 4 $(q 630 722) 1 mask 2>&1 | grep -E "FRAME|Error"; echo ALL; exit; }
/home/user/Tierlist/.recordings/blender/blender -b -P hero/scene.py -- /home/user/Tierlist/.recordings/goal3d/hero_mai/r 16 $(seq -s, $1 ${2:-1} 881) 1 2>&1 | grep -E "FRAME|Error"
echo ALL
