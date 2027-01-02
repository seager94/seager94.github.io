"""Check the batch 4 briefs.

    py cards/batch-4/check_briefs.py                     every brief: shape and Terms
    py cards/batch-4/check_briefs.py area-of-triangles   one brief
    py cards/batch-4/check_briefs.py --numbers <slug>    also require the Numbers python block and run it

A batch 4 brief gives the idea of each card; the build run chooses the numbers and adds a
"## Numbers" section with a python block of assert lines (cards/batch-4/README.md). Before the
run, a brief has no block, so only its shape and Terms are checked. With --numbers the block must
be there and every assert must hold. The checks themselves are the batch 3 ones.
"""
import importlib.util
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('batch3_check_briefs', HERE.parent / 'batch-3' / 'check_briefs.py')
b3 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b3)
b3.BRIEFS = HERE / 'briefs'
b3.NEED_BLOCK = '--numbers' in sys.argv
sys.argv = [a for a in sys.argv if a != '--numbers']

if __name__ == '__main__':
    b3.main()
