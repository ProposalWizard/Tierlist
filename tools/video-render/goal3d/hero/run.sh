# draws every frame of him: outline only before the reveal (fast), then full quality
q(){ seq -s, $1 $2; }
/home/user/Tierlist/.recordings/blender/blender -b -P hero/scene.py -- /home/user/Tierlist/.recordings/goal3d/hero/r 24 826,780,728 1 2>&1 | grep -E "FRAME|Error"
/home/user/Tierlist/.recordings/blender/blender -b -P hero/scene.py -- /home/user/Tierlist/.recordings/goal3d/hero/r 4 $(q 576 668) 1 mask 2>&1 | grep -E "FRAME|Error"
/home/user/Tierlist/.recordings/blender/blender -b -P hero/scene.py -- /home/user/Tierlist/.recordings/goal3d/hero/r 24 $(q 669 727) 1 2>&1 | grep -E "FRAME|Error"
/home/user/Tierlist/.recordings/blender/blender -b -P hero/scene.py -- /home/user/Tierlist/.recordings/goal3d/hero/r 24 $(q 729 779),$(q 781 825),827 1 2>&1 | grep -E "FRAME|Error"
echo ALL
