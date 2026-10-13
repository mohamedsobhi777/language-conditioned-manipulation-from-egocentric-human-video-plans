window.RESULTS = {
 "policies": [
  {
   "name": "FiLM ResNet-18",
   "sub": "ours",
   "sets": {
    "random": {
     "success": 0.9733333333333334,
     "wrong": 0.0,
     "episodes": 150,
     "per_fruit": [
      1.0,
      0.94,
      0.9821428571428571
     ]
    },
    "heldout": {
     "success": 0.98,
     "wrong": 0.0,
     "episodes": 150,
     "per_fruit": [
      0.98,
      0.96,
      1.0
     ]
    },
    "paraphrase": {
     "success": 0.9533333333333334,
     "wrong": 0.0,
     "episodes": 150,
     "per_fruit": [
      1.0,
      0.9,
      0.9772727272727273
     ]
    }
   },
   "video": "videos/film_test_random.mp4"
  },
  {
   "name": "SmolVLA",
   "sub": "450M VLA, 30k steps",
   "sets": {
    "random": {
     "success": 0.22,
     "wrong": 0.06666666666666667,
     "episodes": 150,
     "per_fruit": [
      0.1702127659574468,
      0.3888888888888889,
      0.08163265306122448
     ]
    },
    "heldout": {
     "success": 0.2,
     "wrong": 0.10666666666666667,
     "episodes": 150,
     "per_fruit": [
      0.0,
      0.54,
      0.06
     ]
    },
    "paraphrase": {
     "success": 0.12,
     "wrong": 0.10666666666666667,
     "episodes": 150,
     "per_fruit": [
      0.023255813953488372,
      0.2978723404255319,
      0.05
     ]
    }
   },
   "video": "videos/smolvla_styled_s30_random.mp4"
  },
  {
   "name": "Diffusion Policy",
   "sub": "lerobot, 30k steps",
   "sets": {
    "random": {
     "success": 0.19333333333333333,
     "wrong": 0.52,
     "episodes": 150,
     "per_fruit": [
      0.10638297872340426,
      0.2962962962962963,
      0.16326530612244897
     ]
    },
    "heldout": {
     "success": 0.08,
     "wrong": 0.43333333333333335,
     "episodes": 150,
     "per_fruit": [
      0.08,
      0.06,
      0.1
     ]
    },
    "paraphrase": {
     "success": 0.19333333333333333,
     "wrong": 0.4066666666666667,
     "episodes": 150,
     "per_fruit": [
      0.11627906976744186,
      0.40425531914893614,
      0.08333333333333333
     ]
    }
   },
   "video": "videos/diffusion_random.mp4"
  },
  {
   "name": "ACT",
   "sub": "lerobot, 30k steps",
   "sets": {
    "random": {
     "success": 0.13333333333333333,
     "wrong": 0.16,
     "episodes": 150,
     "per_fruit": [
      0.0425531914893617,
      0.25925925925925924,
      0.08163265306122448
     ]
    },
    "heldout": {
     "success": 0.14666666666666667,
     "wrong": 0.24666666666666667,
     "episodes": 150,
     "per_fruit": [
      0.04,
      0.3,
      0.1
     ]
    },
    "paraphrase": {
     "success": 0.11333333333333333,
     "wrong": 0.28,
     "episodes": 150,
     "per_fruit": [
      0.023255813953488372,
      0.2553191489361702,
      0.06666666666666667
     ]
    }
   },
   "video": "videos/act_random.mp4"
  }
 ],
 "fruits": [
  "persimmon",
  "pear",
  "mandarin"
 ],
 "ablation": {
  "film": {
   "success": 0.9765625,
   "wrong": 0.0,
   "episodes": 128
  },
  "nofilm": {
   "success": 0.2734375,
   "wrong": 0.5078125,
   "episodes": 128
  }
 },
 "film_seeds": [
  0.9765625,
  0.9765625,
  0.9453125
 ]
};
