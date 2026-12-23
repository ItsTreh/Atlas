/* ===========================================================================
   Food database — data only, no page code.

     FOODS       single foods: what 100 g holds, what kind of food it is (for
                 the diet styles), its part in a meal, the most of it one
                 meal takes, what it contains (for "leave out" and the
                 allergens line) and an everyday unit (an egg, a "slice").
     MEAL_IDEAS  the dishes: FOODS at a base portion, with how long they take
                 and one line on how to make them.
     DIETS       which kinds of food each diet style allows, and in words
                 what it is without.
     LEAVE_OUT   what can be left out on top of the diet style.

   A dish's diet fit, its allergens and its nutrients are all worked out from
   its foods, never written by hand: add cheese and it stops being vegan and
   starts containing milk.

   The values are the Canadian Nutrient File's (Health Canada); the number
   after each food is its code there, or the USDA's where it says so. The
   dishes are everyday ones, checked against NHS recipes for how much one
   person gets. docs/meals-research.md has the sources and the limits.

   To add a food: add a FOODS entry. To add a dish: add a MEAL_IDEAS entry.
   Mistakes are reported in the console at load. How a day's dishes are
   chosen and portioned is day-menu.js's.
   ========================================================================= */

/* Kinds of food. A diet style is the set of kinds it allows. */
const DIETS = {
  any:         { label: "Everything",  allows: ["meat", "fish", "egg", "dairy", "plant"] },
  pescatarian: { label: "Pescatarian", allows: ["fish", "egg", "dairy", "plant"], without: "meat" },
  vegetarian:  { label: "Vegetarian",  allows: ["egg", "dairy", "plant"], without: "meat and fish" },
  vegan:       { label: "Vegan",       allows: ["plant"], without: "meat, fish, milk and eggs" }
};

/* What can be left out. A dish goes when any of its foods holds it. */
const LEAVE_OUT = {
  beef: "Beef", pork: "Pork", fish: "Fish", shellfish: "Shellfish", milk: "Milk", eggs: "Eggs",
  gluten: "Gluten", soy: "Soy", nuts: "Nuts", sesame: "Sesame"
};

/* What the numbers of a food are, in order, per 100 g. Salt is counted as
   sodium. `folate` is in µg of folate equivalents, `b12` in µg. */
const NUTRIENTS = ["kcal", "protein", "carbs", "fat", "saturated", "fibre", "sodium", "calcium", "iron", "zinc", "magnesium", "potassium", "folate", "vitaminC", "b12"];

/* A food's part says how it follows the size of the meal: `protein` and
   `starch` are set to meet the meal's protein and calories, `veg` and
   `fruit` grow a little with it, `extra` (nuts, cheese, seeds) follows it
   loosely and `fixed` (oil, a scoop of powder) hardly or not at all. */
const FOODS = {
  // id                name                                 kind    part       most  [kcal, protein, carbs, fat, saturated, fibre, sodium, calcium, iron, zinc, magnesium, potassium, folate, vitamin C, B12]
  // meat and fish, cooked
  "chicken":         f("Chicken breast, cooked",           "meat", "protein", 220, [165, 31, 0, 3.6, 1, 0, 74, 15, 1.04, 1, 29, 256, 4, 0, 0.34]), // 842
  "turkey":          f("Turkey breast, cooked",            "meat", "protein", 220, [159, 31.8, 0, 2.6, 0.9, 0, 47, 6, 0.33, 1.13, 21, 354, 6, 0, 0.91]), // 6872
  "beef-mince":      f("Extra-lean beef mince, cooked",    "meat", "protein", 180, [222, 30.6, 0, 10.1, 4.2, 0, 87, 9, 2.85, 6.88, 29, 415, 7, 0, 2.75], "beef"), // 4998
  "beef-strips":     f("Lean beef strips, cooked",         "meat", "protein", 180, [172, 29, 0, 5.2, 2.2, 0, 58, 6, 2.78, 6.65, 27, 353, 6, 0, 3.2], "beef"), // 6146
  "pork":            f("Pork tenderloin, cooked",          "meat", "protein", 200, [144, 28.4, 0, 2.5, 1.1, 0, 58, 6, 1.3, 2.6, 31, 403, 0, 0.4, 0.55], "pork"), // 1932
  "salmon":          f("Salmon, cooked",                   "fish", "protein", 200, [206, 22.1, 0, 12.3, 2.5, 0, 61, 15, 0.34, 0.43, 30, 384, 34, 3.7, 2.8], "fish"), // 3183
  "white-fish":      f("Cod or other white fish, cooked",  "fish", "protein", 240, [105, 22.8, 0, 0.9, 0.2, 0, 78, 14, 0.49, 0.58, 42, 244, 8, 1, 1.05], "fish"), // 3195
  "tuna":            f("Light tuna, tinned in water",      "fish", "protein", 150, [86, 19.4, 0, 1, 0.2, 0, 247, 17, 1.63, 0.69, 23, 179, 4, 0, 2.55], "fish"), // 3081
  "sardines":        f("Sardines, tinned in oil",          "fish", "protein", 120, [208, 24.6, 0, 11.4, 1.5, 0, 307, 382, 2.92, 1.31, 39, 397, 8, 0, 8.94], "fish"), // 3203
  "prawns":          f("Prawns, cooked",                   "fish", "protein", 160, [119, 22.8, 1.5, 1.7, 0.5, 0, 947, 91, 0.32, 1.63, 37, 170, 24, 0, 1.66], "shellfish"), // 3212
  // eggs and dairy
  "eggs":            f("Eggs",                             "egg", "protein", 200, [141, 11.8, 1.9, 10, 3, 0, 125, 45, 1.39, 1.16, 9, 114, 54, 0, 1.62], "eggs", ["", 50]), // 130
  "yogurt":          f("Plain yogurt",                     "dairy", "protein", 300, [50, 4.6, 3.4, 2, 1.3, 0, 40, 147, 0.12, 0.52, 11, 174, 5, 0.5, 0.24], "milk"), // 6961
  "greek-yogurt":    f("Greek yogurt, 0% fat",             "dairy", "protein", 400, [58, 10.5, 3.2, 0, 0, 0, 33, 109, 0.11, 0.5, 10, 147, 15, 0, 0.18], "milk"), // 6979
  "cottage-cheese":  f("Cottage cheese, low fat",          "dairy", "protein", 300, [81, 10.4, 4.8, 2.3, 1.2, 0, 308, 111, 0.13, 0.51, 9, 125, 8, 0, 0.47], "milk"), // 120
  "milk":            f("Semi-skimmed milk",                "dairy", "starch", 400, [50, 3.3, 4.8, 2, 1.3, 0, 47, 120, 0.02, 0.48, 11, 140, 5, 0.2, 0.53], "milk"), // 61
  "cheese":          f("Cheddar",                          "dairy", "extra", 50, [406, 24, 1.3, 33.8, 19.4, 0, 644, 675, 0.16, 3.43, 27, 76, 26, 0, 0.88], "milk"), // 119
  "feta":            f("Feta",                             "dairy", "extra", 60, [264, 14.2, 4.1, 21.3, 14.9, 0, 917, 493, 0.65, 2.88, 19, 62, 32, 0, 1.69], "milk"), // 108
  "mozzarella":      f("Mozzarella",                       "dairy", "extra", 90, [254, 24.3, 2.8, 15.9, 10.1, 0, 619, 782, 0.22, 2.76, 23, 84, 9, 0, 0.82], "milk"), // 111
  "parmesan":        f("Parmesan",                         "dairy", "extra", 25, [392, 35.8, 3.2, 25.8, 16.4, 0, 1376, 1184, 0.82, 2.75, 44, 92, 7, 0, 1.2], "milk"), // 40
  "whey":            f("Whey protein",                     "dairy", "fixed", 30, [352, 78.1, 6.3, 1.6, 0.8, 3.1, 156, 469, 1.13, 6.18, 195, 500, 33, 0, 2.45], "milk", ["scoop", 30]), // 7231
  // beans, lentils and soy
  "tofu":            f("Firm tofu",                        "plant", "protein", 300, [91, 9.9, 2, 5.8, 0.5, 0.4, 8, 175, 1.84, 1.1, 53, 132, 17, 0.5, 0], "soy"), // 4909
  "tempeh":          f("Tempeh",                           "plant", "protein", 200, [197, 18.2, 9.3, 11.4, 3.4, 0, 14, 96, 2.13, 1.57, 77, 401, 21, 0, 0.14], "soy"), // 4986
  "edamame":         f("Edamame beans",                    "plant", "protein", 200, [122, 10.9, 9.9, 5.2, 0.6, 5.2, 6, 63, 2.27, 1.37, 64, 436, 311, 6.1, 0], "soy"), // 6218
  "soy-milk":        f("Soy milk, fortified",              "plant", "starch", 400, [33, 2.9, 1.7, 1.6, 0.2, 0.5, 37, 123, 0.46, 0.39, 12, 148, 19, 1, 0.39], "soy"), // 6330
  "soy-yogurt":      f("Soy yogurt, plain",                "plant", "protein", 350, [68, 3.7, 9.8, 1.6, 0.3, 1.3, 8, 67, 0.8, 0.46, 25, 176, 9, 45, 0.02], "soy"), // 6987
  "soy-powder":      f("Soy protein powder",               "plant", "fixed", 30, [388, 55.6, 28.9, 5.6, 1.1, 6.7, 733, 178, 12, 6.6, 64, 933, 289, 0, 0], "soy", ["scoop", 30]), // 7232
  "lentils":         f("Lentils, cooked",                  "plant", "protein", 320, [116, 9, 20.1, 0.4, 0.1, 4.3, 2, 19, 3.33, 1.27, 36, 369, 181, 1.5, 0]), // 3393
  "red-lentils":     f("Red lentils, cooked",              "plant", "protein", 360, [106, 7.6, 18.1, 0.7, 0.1, 3.3, 2, 13, 2.31, 1.19, 22, 177, 62, 0.5, 0]), // 5918
  "chickpeas":       f("Chickpeas, tinned and rinsed",     "plant", "protein", 240, [138, 7, 22.9, 2.5, 0.2, 6.3, 212, 43, 0.98, 0.59, 24, 109, 41, 0.1, 0]), // 7061
  "kidney-beans":    f("Kidney beans, tinned and rinsed",  "plant", "protein", 240, [121, 8.1, 20.8, 0.9, 0.3, 7.5, 208, 58, 1.5, 0.74, 29, 250, 23, 0.2, 0]), // 7085
  "black-beans":     f("Black beans, cooked",              "plant", "protein", 240, [132, 8.9, 23.7, 0.5, 0.1, 7, 1, 27, 2.1, 1.12, 70, 355, 149, 0, 0]), // 3377
  "white-beans":     f("White beans, cooked",              "plant", "protein", 260, [139, 9.7, 25.1, 0.3, 0.1, 6.9, 6, 90, 3.7, 1.38, 63, 561, 81, 0, 0]), // 3386
  "baked-beans":     f("Baked beans",                      "plant", "protein", 300, [94, 4.8, 21.1, 0.4, 0.1, 4.1, 343, 34, 1.19, 2.28, 27, 224, 12, 0, 0]), // 3248
  "falafel":         f("Falafel",                          "plant", "protein", 150, [333, 13.3, 31.8, 17.8, 2.4, 7.8, 294, 54, 3.42, 1.5, 82, 585, 104, 1.6, 0], "gluten"), // 3339
  "hummus":          f("Hummus",                           "plant", "extra", 100, [237, 7.8, 15, 17.8, 2.6, 5.5, 426, 47, 2.54, 1.44, 75, 312, 48, 0, 0], "sesame"), // USDA 174289
  // grains and potatoes
  "oats":            f("Oats, dry",                        "plant", "starch", 120, [388, 13.3, 66.7, 7.2, 1.3, 9.3, 3, 52, 3.8, 3.07, 135, 383, 49, 0, 0], "gluten"), // 1439
  "wheat-biscuits":  f("Wheat biscuits",                   "plant", "starch", 80, [355, 10.2, 79.3, 2.2, 0.4, 11.2, 307, 26, 16.9, 2.69, 94, 395, 19, 0, 0], "gluten", ["", 20]), // 1249
  "bread":           f("Wholegrain bread",                 "plant", "starch", 160, [262, 11, 46.4, 3.3, 0.8, 6.3, 540, 100, 2.31, 1.78, 77, 215, 32, 0.1, 0.17], "gluten", ["slice", 40]), // 7196
  "pitta":           f("Wholewheat pitta",                 "plant", "starch", 128, [266, 9.8, 55, 2.6, 0.4, 7.4, 444, 15, 3.06, 1.52, 69, 170, 35, 0, 0], "gluten", ["", 64]), // 3709
  "wrap":            f("Wholewheat wrap",                  "plant", "starch", 120, [310, 9.8, 45.9, 9.8, 4.9, 9.8, 512, 244, 2.63, 1.92, 85, 262, 138, 0, 0], "gluten", ["", 60]), // 7258
  "corn-tortilla":   f("Small corn tortillas",             "plant", "starch", 125, [222, 5.7, 46.6, 2.5, 0.3, 5.2, 11, 175, 1.4, 0.94, 65, 154, 183, 0, 0], "", ["", 25]), // 4048
  "crispbread":      f("Rye crispbread",                   "plant", "starch", 50, [366, 7.9, 82.2, 1.3, 0.1, 16.5, 410, 31, 2.43, 2.39, 78, 319, 65, 0, 0], "gluten", ["slice", 10]), // 3861
  "rice-cakes":      f("Brown rice cakes",                 "plant", "starch", 45, [387, 8.2, 81.5, 2.8, 0.6, 4.2, 26, 11, 1.49, 3, 131, 290, 21, 0, 0], "", ["", 9]), // 4387
  "brown-rice":      f("Brown rice, cooked",               "plant", "starch", 400, [111, 2.6, 23, 0.9, 0.2, 1.5, 5, 10, 0.42, 0.63, 43, 43, 4, 0, 0]), // 4497
  "rice":            f("White rice, cooked",               "plant", "starch", 400, [130, 2.7, 28.2, 0.3, 0.1, 0.4, 1, 10, 0.2, 0.49, 12, 35, 3, 0, 0]), // 4523
  "pasta":           f("Wholewheat pasta, cooked",         "plant", "starch", 420, [124, 5.3, 26.5, 0.5, 0.1, 3.2, 3, 15, 1.06, 0.81, 30, 44, 5, 0, 0], "gluten"), // 4517
  "egg-noodles":     f("Egg noodles, cooked",              "egg", "starch", 380, [138, 4.5, 25.2, 2.1, 0.4, 1.2, 5, 12, 1.47, 0.65, 21, 38, 163, 0, 0.09], "gluten eggs"), // 4458
  "soba":            f("Soba noodles, cooked",             "plant", "starch", 400, [99, 5.1, 21.4, 0.1, 0, 0, 60, 4, 0.48, 0.12, 9, 35, 7, 0, 0], "gluten"), // 4461
  "couscous":        f("Couscous, cooked",                 "plant", "starch", 380, [112, 3.8, 23.2, 0.2, 0, 0.9, 5, 8, 0.38, 0.26, 8, 58, 15, 0, 0], "gluten"), // 4490
  "quinoa":          f("Quinoa, cooked",                   "plant", "starch", 380, [120, 4.4, 21.3, 1.9, 0.2, 2.8, 7, 17, 1.49, 1.09, 64, 172, 42, 0, 0]), // 5917
  "potatoes":        f("Potatoes, boiled",                 "plant", "starch", 550, [87, 1.9, 20.1, 0.1, 0, 1.5, 4, 5, 0.31, 0.3, 22, 379, 10, 13, 0]), // 2421
  "baked-potato":    f("Baked potato, with skin",          "plant", "starch", 550, [93, 2.5, 21.1, 0.1, 0, 2.2, 10, 15, 1.08, 0.36, 28, 535, 28, 9.6, 0]), // 2478
  "sweet-potato":    f("Sweet potato, baked",              "plant", "starch", 500, [90, 2, 20.7, 0.1, 0.1, 3.3, 36, 38, 0.69, 0.32, 27, 475, 6, 19.6, 0]), // 2241
  // vegetables
  "tomatoes":        f("Tomatoes",                         "plant", "veg", 250, [18, 0.9, 3.9, 0.2, 0, 1.2, 5, 10, 0.27, 0.17, 11, 237, 15, 13.7, 0]), // 2460
  "tinned-tomatoes": f("Tinned tomatoes",                  "plant", "veg", 300, [16, 0.8, 3.5, 0.3, 0, 0.8, 115, 33, 0.57, 0.12, 10, 191, 8, 14.2, 0]), // 2462
  "onion":           f("Onion, cooked",                    "plant", "veg", 120, [44, 1.4, 10.2, 0.2, 0, 1.7, 3, 22, 0.24, 0.21, 11, 166, 15, 5.2, 0]), // 2402
  "pepper":          f("Peppers",                          "plant", "veg", 200, [31, 1, 6, 0.3, 0, 1.4, 4, 7, 0.43, 0.25, 12, 211, 46, 127.7, 0]), // 2484
  "spinach":         f("Spinach, cooked",                  "plant", "veg", 180, [23, 3, 3.8, 0.3, 0, 2.4, 70, 136, 3.57, 0.76, 87, 466, 146, 9.8, 0]), // 2214
  "broccoli":        f("Broccoli, cooked",                 "plant", "veg", 250, [35, 2.4, 7.2, 0.4, 0.1, 2.4, 41, 40, 0.67, 0.45, 21, 293, 108, 64.9, 0]), // 2375
  "carrots":         f("Carrots, cooked",                  "plant", "veg", 200, [35, 0.8, 8.2, 0.2, 0, 2.7, 58, 30, 0.34, 0.2, 10, 235, 14, 3.6, 0]), // 2381
  "raw-carrots":     f("Carrot sticks",                    "plant", "veg", 150, [41, 0.9, 9.6, 0.2, 0, 2.4, 69, 33, 0.3, 0.24, 12, 320, 19, 5.9, 0]), // 2380
  "mushrooms":       f("Mushrooms, cooked",                "plant", "veg", 180, [28, 2.2, 5.3, 0.5, 0.1, 2.2, 2, 6, 1.74, 0.87, 12, 356, 18, 4, 0]), // 2123
  "courgette":       f("Courgette, cooked",                "plant", "veg", 200, [15, 1.1, 2.7, 0.4, 0.1, 1, 3, 18, 0.37, 0.33, 19, 264, 28, 12.9, 0]), // 2226
  "pak-choi":        f("Pak choi, cooked",                 "plant", "veg", 200, [11, 1.6, 1.8, 0.2, 0, 1, 34, 93, 1.04, 0.17, 11, 371, 41, 26, 0]), // 2039
  "kale":            f("Kale, cooked",                     "plant", "veg", 180, [28, 1.9, 5.6, 0.4, 0.1, 2, 23, 72, 0.9, 0.24, 18, 228, 13, 41, 0]), // 2105
  "green-beans":     f("Green beans, cooked",              "plant", "veg", 200, [35, 1.9, 7.9, 0.3, 0.1, 2.4, 1, 44, 0.65, 0.25, 18, 146, 33, 9.7, 0]), // 2371
  "peas":            f("Peas, cooked",                     "plant", "veg", 180, [78, 5.2, 14.3, 0.3, 0, 4.4, 72, 24, 1.52, 0.67, 22, 110, 59, 9.9, 0]), // 2412
  "sweetcorn":       f("Sweetcorn",                        "plant", "veg", 140, [81, 2.5, 19.3, 0.7, 0.1, 1.9, 1, 3, 0.47, 0.63, 28, 233, 35, 3.5, 0]), // 2392
  "cabbage":         f("Red cabbage, raw",                 "plant", "veg", 150, [31, 1.4, 7.4, 0.2, 0, 2.1, 27, 45, 0.8, 0.22, 16, 243, 18, 57, 0]), // 2034
  "cucumber":        f("Cucumber",                         "plant", "veg", 200, [16, 0.7, 3.6, 0.1, 0, 0.7, 2, 16, 0.28, 0.2, 13, 147, 7, 2.8, 0]), // 2363
  "lettuce":         f("Lettuce",                          "plant", "veg", 120, [17, 1.2, 3.3, 0.3, 0, 2.1, 8, 33, 0.97, 0.23, 14, 247, 136, 4, 0]), // 2116
  // fruit
  "banana":          f("Banana",                           "plant", "fruit", 240, [89, 1.1, 22.8, 0.3, 0.1, 1.7, 1, 5, 0.26, 0.15, 27, 358, 20, 8.7, 0], "", ["", 120]), // 1704
  "apple":           f("Apple",                            "plant", "fruit", 180, [52, 0.3, 13.8, 0.2, 0, 1.9, 1, 6, 0.12, 0.04, 5, 107, 3, 4.6, 0], "", ["", 180]), // 1696
  "orange":          f("Orange",                           "plant", "fruit", 280, [47, 0.9, 11.8, 0.1, 0, 1.8, 0, 40, 0.1, 0.07, 10, 181, 30, 53.2, 0], "", ["", 140]), // 1722
  "pear":            f("Pear",                             "plant", "fruit", 180, [57, 0.4, 15.2, 0.1, 0, 3, 1, 9, 0.18, 0.1, 7, 116, 7, 4.3, 0], "", ["", 180]), // 1731
  "peach":           f("Peach",                            "plant", "fruit", 300, [39, 0.9, 9.5, 0.3, 0, 1.9, 0, 6, 0.25, 0.17, 9, 190, 4, 6.6, 0], "", ["", 150]), // 1728
  "kiwi":            f("Kiwi",                             "plant", "fruit", 210, [61, 1.1, 14.7, 0.5, 0, 3, 3, 34, 0.31, 0.14, 17, 312, 25, 92.7, 0], "", ["", 70]), // 1585
  "clementine":      f("Clementines",                      "plant", "fruit", 225, [47, 0.8, 12, 0.1, 0, 1.7, 1, 30, 0.14, 0.06, 10, 177, 24, 48.8, 0], "", ["", 75]), // 5956
  "grapes":          f("Grapes",                           "plant", "fruit", 200, [69, 0.7, 18.1, 0.2, 0.1, 1.2, 2, 10, 0.36, 0.07, 7, 191, 2, 3.2, 0]), // 1718
  "blueberries":     f("Blueberries",                      "plant", "fruit", 200, [57, 0.7, 14.5, 0.3, 0, 2.6, 1, 6, 0.28, 0.16, 6, 77, 6, 9.7, 0]), // 1705
  "raspberries":     f("Raspberries",                      "plant", "fruit", 200, [53, 1.2, 11.9, 0.7, 0, 6.5, 1, 25, 0.69, 0.42, 22, 151, 21, 26.2, 0]), // 1747
  "strawberries":    f("Strawberries",                     "plant", "fruit", 250, [33, 0.7, 7.7, 0.3, 0, 2.2, 1, 16, 0.41, 0.14, 13, 153, 24, 58.8, 0]), // 1749
  "raisins":         f("Raisins",                          "plant", "extra", 40, [299, 3.1, 79.2, 0.5, 0.1, 3.6, 11, 50, 1.88, 0.22, 32, 749, 5, 2.3, 0]), // 1745
  // nuts, seeds, oils and flavour
  "avocado":         f("Avocado",                          "plant", "extra", 120, [160, 2, 8.5, 14.7, 2.1, 6.7, 7, 12, 0.55, 0.64, 29, 485, 81, 10, 0]), // 1511
  "almonds":         f("Almonds",                          "plant", "extra", 40, [579, 21.1, 21.6, 49.9, 3.8, 12.5, 1, 269, 3.71, 3.12, 270, 733, 44, 0, 0], "nuts"), // 2534
  "walnuts":         f("Walnuts",                          "plant", "extra", 40, [655, 15.2, 13.7, 65.2, 6.1, 6.7, 2, 98, 2.91, 3.09, 158, 441, 98, 1.3, 0], "nuts"), // 2590
  "cashews":         f("Cashews",                          "plant", "extra", 40, [574, 15.3, 32.7, 46.4, 9.2, 3, 16, 45, 6, 5.6, 260, 565, 69, 0, 0], "nuts"), // 2546
  "peanut-butter":   f("Peanut butter",                    "plant", "extra", 45, [585, 23.7, 21.5, 49.7, 6.9, 8, 6, 54, 2.26, 3.31, 176, 658, 145, 0, 0], "nuts"), // 6289
  "pumpkin-seeds":   f("Pumpkin seeds",                    "plant", "extra", 35, [559, 30.2, 10.7, 49, 8.7, 6, 7, 46, 8.82, 7.81, 592, 809, 58, 1.9, 0]), // 2516
  "sunflower-seeds": f("Sunflower seeds",                  "plant", "extra", 35, [585, 20.8, 20, 51.5, 4.5, 8.6, 9, 78, 5.25, 5, 325, 645, 227, 1.4, 0]), // 2526
  "chia":            f("Chia seeds",                       "plant", "extra", 25, [486, 16.5, 42.1, 30.7, 3.3, 34.4, 16, 631, 7.72, 4.58, 335, 407, 49, 1.6, 0]), // 2511
  "tahini":          f("Tahini",                           "plant", "extra", 30, [595, 17, 21.2, 53.8, 7.5, 9.3, 115, 426, 8.95, 4.62, 95, 414, 98, 0, 0], "sesame"), // 2593
  "coconut-milk":    f("Coconut milk, tinned",             "plant", "fixed", 80, [197, 2, 2.8, 21.3, 18.9, 0, 13, 18, 3.3, 0.56, 46, 220, 14, 1, 0]), // 2565
  "olive-oil":       f("Olive oil",                        "plant", "fixed", 15, [885, 0, 0, 100, 13.8, 0, 2, 1, 0.56, 0, 0, 1, 0, 0, 0]), // 422
  "soy-sauce":       f("Soy sauce, reduced salt",          "plant", "fixed", 15, [57, 9.1, 5.6, 0.3, 0, 0.6, 3598, 30, 1.35, 0.79, 69, 352, 44, 0, 0], "soy gluten") // 3416
};

function f(name, kind, part, most, per100, contains = "", unit = null) {
  return { name, kind, part, most, per100, contains: contains ? contains.split(" ") : [], unit: unit && { name: unit[0], grams: unit[1] } };
}

/*
 * The dishes. `kinds` are the meals a dish suits (breakfast, main, snack; see
 * MEAL_FOCUS in nutrition.js); `foods` are [food id, grams] at a base portion,
 * as eaten: cooked where the food says so. `minutes` is a rough time to make
 * it, ATLAS's own estimate, and `keeps` that it is as good the day after.
 */
const MEAL_IDEAS = [
  // breakfasts
  d("Blueberry & walnut porridge", "breakfast", 10, "Simmer the oats in the soy milk, then top with the rest.",
    [["oats", 60], ["soy-milk", 250], ["blueberries", 100], ["walnuts", 15]]),
  d("Overnight oats with raspberries", "breakfast", 5, "Mix in a jar the night before; it is ready in the morning.",
    [["oats", 50], ["yogurt", 150], ["milk", 100], ["raspberries", 100], ["almonds", 10]], true),
  d("Overnight oats with chia", "breakfast", 5, "Mix in a jar the night before; it is ready in the morning.",
    [["oats", 50], ["soy-yogurt", 150], ["soy-milk", 100], ["strawberries", 120], ["chia", 10]], true),
  d("Greek yogurt, oats & berries", "breakfast", 5, "Layer it in a bowl; toast the oats first if you have time.",
    [["greek-yogurt", 250], ["oats", 45], ["blueberries", 100], ["almonds", 15]]),
  d("Scrambled eggs on toast", "breakfast", 10, "Cook the tomatoes and spinach first, then the eggs, gently.",
    [["eggs", 100], ["bread", 80], ["tomatoes", 120], ["spinach", 60], ["olive-oil", 5]]),
  d("Pepper & mushroom omelette", "breakfast", 15, "Fry the vegetables, pour the eggs over and fold.",
    [["eggs", 100], ["pepper", 80], ["mushrooms", 80], ["cheese", 15], ["bread", 80], ["olive-oil", 5]]),
  d("Shakshuka", "breakfast main", 25, "Simmer the sauce with the chickpeas, then poach the eggs in it.",
    [["eggs", 100], ["tinned-tomatoes", 200], ["pepper", 70], ["onion", 40], ["chickpeas", 80], ["bread", 40], ["olive-oil", 5]]),
  d("Beans on toast with mushrooms", "breakfast", 10, "Fry the mushrooms and tomatoes, warm the beans, pile on toast.",
    [["baked-beans", 200], ["bread", 80], ["mushrooms", 80], ["tomatoes", 80], ["olive-oil", 5]]),
  d("Tofu scramble on toast", "breakfast", 15, "Crumble the tofu into the fried vegetables with turmeric.",
    [["tofu", 180], ["bread", 80], ["pepper", 80], ["spinach", 60], ["olive-oil", 5]]),
  d("Egg & bean breakfast wrap", "breakfast", 15, "Scramble the eggs with the pepper, then roll it all up.",
    [["wrap", 60], ["eggs", 100], ["black-beans", 60], ["pepper", 60], ["tomatoes", 80]]),
  d("Black bean & avocado wrap", "breakfast main", 10, "Warm the beans with cumin, then roll with the rest.",
    [["wrap", 60], ["black-beans", 140], ["avocado", 40], ["tomatoes", 80], ["sweetcorn", 40]]),
  d("White beans & avocado on toast", "breakfast", 10, "Mash the beans and avocado with lemon, top with tomato.",
    [["bread", 80], ["white-beans", 120], ["avocado", 40], ["tomatoes", 120], ["pumpkin-seeds", 10]]),
  d("Peanut butter & banana toast", "breakfast", 5, "Toast, spread and slice; the soy milk is a glass beside it.",
    [["bread", 80], ["peanut-butter", 20], ["banana", 120], ["soy-milk", 250]]),
  d("Wheat biscuits, yogurt & banana", "breakfast", 5, "Pour the milk over, then the yogurt and the fruit.",
    [["wheat-biscuits", 40], ["milk", 200], ["greek-yogurt", 120], ["banana", 120]]),
  d("Cottage cheese & tomato toast", "breakfast", 5, "Pile it on toast with black pepper.",
    [["cottage-cheese", 180], ["bread", 80], ["tomatoes", 120], ["sunflower-seeds", 10]]),
  d("Sardines on toast", "breakfast main", 10, "Grill the sardines on the toast with the tomatoes beside.",
    [["sardines", 90], ["bread", 80], ["tomatoes", 150]]),
  d("Quinoa bowl with kiwi", "breakfast", 5, "Use quinoa cooked the day before, cold or warmed.",
    [["quinoa", 150], ["soy-yogurt", 180], ["kiwi", 140], ["almonds", 15], ["raisins", 10]]),
  d("Potato, pepper & egg hash", "breakfast main", 25, "Fry the boiled potatoes until crisp, then add the rest.",
    [["potatoes", 250], ["eggs", 100], ["pepper", 80], ["onion", 40], ["spinach", 60], ["olive-oil", 8]]),
  d("Chickpea & spinach hash", "breakfast main", 25, "Fry the boiled potatoes until crisp, then add the rest.",
    [["potatoes", 200], ["chickpeas", 130], ["spinach", 80], ["tomatoes", 100], ["olive-oil", 8]]),
  d("Toasted oats, seeds & apple", "breakfast", 10, "Toast the oats and seeds in a dry pan, spoon over the yogurt.",
    [["oats", 50], ["soy-yogurt", 200], ["apple", 180], ["sunflower-seeds", 10], ["raisins", 10]]),
  d("Protein porridge & banana", "breakfast", 10, "Stir the powder in off the heat, so it stays smooth.",
    [["oats", 55], ["milk", 250], ["whey", 30], ["banana", 120]]),
  d("Soy protein porridge & berries", "breakfast", 10, "Stir the powder in off the heat, so it stays smooth.",
    [["oats", 55], ["soy-milk", 250], ["soy-powder", 30], ["blueberries", 100]]),
  d("Yogurt, banana & seeds", "breakfast", 2, "Slice the banana over and scatter the seeds.",
    [["soy-yogurt", 250], ["banana", 120], ["pumpkin-seeds", 15], ["raspberries", 80]]),
  d("Quinoa porridge & raspberries", "breakfast", 10, "Warm cooked quinoa in the milk until thick.",
    [["quinoa", 170], ["milk", 200], ["greek-yogurt", 100], ["raspberries", 100], ["walnuts", 10]]),
  d("Eggs & beans on corn tortillas", "breakfast main", 15, "Warm the tortillas, simmer the beans and tomato, fry the eggs.",
    [["corn-tortilla", 75], ["eggs", 100], ["black-beans", 70], ["tomatoes", 150], ["olive-oil", 5]]),
  d("Black beans & avocado on corn tortillas", "breakfast main", 10, "Warm the tortillas and the beans, top with the rest.",
    [["corn-tortilla", 75], ["black-beans", 130], ["avocado", 50], ["tomatoes", 120]]),

  // main meals: meat
  d("Chicken, rice & broccoli", "main", 25, "Pan-fry the chicken while the rice cooks; steam the vegetables.",
    [["chicken", 130], ["brown-rice", 200], ["broccoli", 120], ["carrots", 80], ["olive-oil", 8]], true),
  d("Chicken curry & rice", "main", 35, "Brown the chicken with the spices, then simmer in the tomatoes.",
    [["chicken", 130], ["tinned-tomatoes", 150], ["pepper", 80], ["onion", 80], ["rice", 180], ["olive-oil", 8]], true),
  d("Chicken & vegetable couscous", "main", 20, "Roast or fry the vegetables, fork them through the couscous.",
    [["chicken", 120], ["couscous", 200], ["courgette", 100], ["pepper", 80], ["chickpeas", 50, "extra"], ["olive-oil", 8]], true),
  d("Chicken pitta & salad", "main", 10, "Fill the pitta and spoon the yogurt over.",
    [["chicken", 120], ["pitta", 64], ["lettuce", 50], ["tomatoes", 80], ["cucumber", 80], ["yogurt", 50, "extra"]]),
  d("Chicken noodle soup", "main", 20, "Simmer the vegetables with ginger, add the noodles and chicken.",
    [["chicken", 110], ["egg-noodles", 180], ["pak-choi", 100], ["carrots", 60], ["sweetcorn", 40], ["soy-sauce", 10]]),
  d("Chicken burrito bowl", "main", 25, "Cook the chicken with cumin and paprika, build it over the rice.",
    [["chicken", 110], ["brown-rice", 170], ["black-beans", 60, "extra"], ["pepper", 80], ["tomatoes", 100], ["avocado", 40]], true),
  d("Turkey stir-fry & noodles", "main", 20, "Very hot pan: the turkey first, then the vegetables, then noodles.",
    [["turkey", 130], ["egg-noodles", 180], ["pepper", 80], ["mushrooms", 60], ["pak-choi", 80], ["soy-sauce", 10], ["olive-oil", 8]]),
  d("Turkey, sweet potato & green beans", "main", 40, "Bake the sweet potato; pan-fry the turkey near the end.",
    [["turkey", 130], ["sweet-potato", 250], ["green-beans", 150], ["olive-oil", 10]]),
  d("Chilli con carne", "main", 45, "Brown the mince and onion, then simmer with the rest.",
    [["beef-mince", 90], ["kidney-beans", 80, "extra"], ["tinned-tomatoes", 150], ["pepper", 70], ["onion", 50], ["brown-rice", 180]], true),
  d("Spaghetti bolognese", "main", 40, "Brown the mince, add the vegetables and tomatoes, simmer.",
    [["beef-mince", 90], ["pasta", 210], ["tinned-tomatoes", 150], ["mushrooms", 60], ["carrots", 50], ["onion", 40], ["parmesan", 10]], true),
  d("Cottage pie", "main", 60, "Simmer the mince and vegetables, top with mash and bake.",
    [["beef-mince", 100], ["potatoes", 300], ["carrots", 70], ["peas", 80], ["onion", 50]], true),
  d("Beef & broccoli with rice", "main", 20, "Sear the beef quickly, take it out, and return it at the end.",
    [["beef-strips", 120], ["rice", 200], ["broccoli", 150], ["pepper", 60], ["soy-sauce", 10], ["olive-oil", 8]]),
  d("Pork & white bean casserole", "main", 60, "Brown the pork, then simmer it slowly with everything else.",
    [["pork", 110], ["white-beans", 80, "extra"], ["tinned-tomatoes", 130], ["carrots", 80], ["onion", 50], ["potatoes", 180], ["olive-oil", 5]], true),
  d("Pork, potatoes & kale", "main", 30, "Pan-fry the pork and rest it while the kale cooks.",
    [["pork", 130], ["potatoes", 280], ["kale", 120], ["carrots", 60], ["olive-oil", 10]]),

  // main meals: fish
  d("Salmon, potatoes & greens", "main", 25, "Bake the salmon for about 15 minutes while the potatoes boil.",
    [["salmon", 130], ["potatoes", 260], ["broccoli", 120], ["peas", 60]]),
  d("Salmon & broccoli pasta", "main", 20, "Flake the baked salmon through the pasta with lemon and yogurt.",
    [["salmon", 100], ["pasta", 210], ["broccoli", 130], ["peas", 60], ["yogurt", 50, "extra"]]),
  d("Salmon rice bowl", "main", 20, "Build it over the rice, with the vegetables raw or barely cooked.",
    [["salmon", 110], ["brown-rice", 190], ["edamame", 50, "extra"], ["cucumber", 80], ["raw-carrots", 70], ["soy-sauce", 8]]),
  d("Baked fish, sweet potato & peas", "main", 40, "Bake the sweet potato in wedges, the fish for the last 15 minutes.",
    [["white-fish", 160], ["sweet-potato", 260], ["peas", 110], ["olive-oil", 10]]),
  d("Kedgeree", "main", 30, "Fold the flaked fish and boiled egg through spiced rice.",
    [["white-fish", 110], ["eggs", 50, "extra"], ["brown-rice", 200], ["peas", 80], ["onion", 50], ["olive-oil", 8]]),
  d("Fish tacos", "main", 20, "Fry the fish with paprika, fill the tortillas, squeeze lime over.",
    [["white-fish", 140], ["corn-tortilla", 75], ["cabbage", 80], ["tomatoes", 80], ["avocado", 50], ["yogurt", 40, "extra"]]),
  d("Tuna & sweetcorn pasta", "main", 20, "Simmer the tomatoes and onion, stir in the tuna and sweetcorn.",
    [["tuna", 110], ["pasta", 220], ["tinned-tomatoes", 150], ["sweetcorn", 60], ["onion", 40], ["olive-oil", 8]], true),
  d("Jacket potato, tuna & beans", "main", 60, "Bake the potato for an hour, or 10 minutes in a microwave.",
    [["tuna", 100], ["baked-potato", 300], ["white-beans", 60, "extra"], ["tomatoes", 100], ["cucumber", 80], ["olive-oil", 8]]),
  d("Prawn jambalaya", "main", 35, "Cook the rice in the spiced tomatoes, add the prawns at the end.",
    [["prawns", 110], ["brown-rice", 220], ["pepper", 80], ["tinned-tomatoes", 150], ["onion", 50], ["olive-oil", 8]]),

  // main meals: eggs and dairy
  d("Potato, courgette & feta frittata", "main", 30, "Fry the vegetables, add the eggs, finish under the grill.",
    [["eggs", 150], ["potatoes", 200], ["courgette", 100], ["pepper", 60], ["feta", 25], ["lettuce", 40], ["olive-oil", 5]], true),
  d("Lentil, red cabbage & feta salad", "main", 10, "Toss it all with lemon and oil, the pitta beside it.",
    [["lentils", 180], ["feta", 40], ["cabbage", 80], ["cucumber", 80], ["tomatoes", 80], ["pitta", 64], ["olive-oil", 5]], true),
  d("Bean & cheese quesadilla", "main", 15, "Fill, fold and toast in a dry pan; the tomatoes are the salad.",
    [["wrap", 60], ["black-beans", 140], ["cheese", 35], ["pepper", 80], ["tomatoes", 120]]),
  d("Tomato, bean & mozzarella pasta bake", "main", 40, "Stir the sauce through the pasta, top with cheese and bake.",
    [["pasta", 190], ["white-beans", 100], ["mozzarella", 45], ["tinned-tomatoes", 180], ["spinach", 70]], true),
  d("Egg-fried rice & peas", "main", 15, "Use cold rice from the fridge; scramble the eggs in at the end.",
    [["eggs", 100], ["brown-rice", 210], ["peas", 80], ["carrots", 70], ["sweetcorn", 40], ["soy-sauce", 8], ["olive-oil", 5]]),

  // main meals: plants only
  d("Lentil dhal, rice & spinach", "main", 35, "Simmer the lentils with the spices, stir the spinach in last.",
    [["red-lentils", 240], ["rice", 150], ["spinach", 80], ["tinned-tomatoes", 100], ["onion", 60], ["olive-oil", 10]], true),
  d("Chickpea & spinach curry", "main", 30, "Fry the onion and spices, simmer with the tomatoes and coconut.",
    [["chickpeas", 170], ["tinned-tomatoes", 150], ["spinach", 80], ["onion", 60], ["coconut-milk", 30], ["brown-rice", 170]], true),
  d("Three-bean chilli", "main", 35, "Simmer everything but the rice and avocado for half an hour.",
    [["kidney-beans", 100], ["black-beans", 90], ["tinned-tomatoes", 150], ["pepper", 80], ["sweetcorn", 40], ["brown-rice", 160], ["avocado", 30], ["olive-oil", 5]], true),
  d("Tofu stir-fry & rice", "main", 25, "Press the tofu and fry it crisp before the vegetables go in.",
    [["tofu", 200], ["brown-rice", 190], ["broccoli", 100], ["pepper", 80], ["cashews", 15], ["soy-sauce", 10], ["olive-oil", 5]]),
  d("Tofu & sweet potato curry", "main", 35, "Simmer the sweet potato in the coconut, add the fried tofu.",
    [["tofu", 190], ["sweet-potato", 150], ["rice", 110], ["peas", 70], ["onion", 50], ["coconut-milk", 40]], true),
  d("Lentil bolognese", "main", 35, "Fry the vegetables, add the lentils and tomatoes, simmer.",
    [["lentils", 180], ["pasta", 200], ["tinned-tomatoes", 180], ["mushrooms", 60], ["carrots", 60], ["olive-oil", 8]], true),
  d("Tempeh & quinoa bowl", "main", 25, "Fry the tempeh in slices, build it over the quinoa with tahini.",
    [["tempeh", 110], ["quinoa", 180], ["broccoli", 100], ["raw-carrots", 70], ["tahini", 10]], true),
  d("Falafel & hummus pitta", "main", 15, "Warm the falafel, fill the pitta, eat the rest as a salad.",
    [["falafel", 90], ["pitta", 64], ["hummus", 40], ["lettuce", 50], ["tomatoes", 100], ["cucumber", 80]]),
  d("Black bean burrito bowl", "main", 20, "Warm the beans with cumin, build it over the rice with lime.",
    [["black-beans", 180], ["brown-rice", 170], ["pepper", 80], ["tomatoes", 100], ["sweetcorn", 50], ["avocado", 50]], true),
  d("White bean & kale stew", "main", 35, "Simmer the beans and vegetables with rosemary, bread beside.",
    [["white-beans", 210], ["kale", 80], ["carrots", 80], ["tinned-tomatoes", 150], ["onion", 50], ["bread", 80], ["olive-oil", 10]], true),
  d("Lentil & carrot soup with bread", "main", 30, "Simmer until soft and blend it, or leave it chunky.",
    [["red-lentils", 230], ["carrots", 120], ["onion", 60], ["tinned-tomatoes", 100], ["bread", 80], ["olive-oil", 8]], true),
  d("Peanut noodles & edamame", "main", 15, "Loosen the peanut butter with hot water and toss it all.",
    [["edamame", 130], ["soba", 190], ["peanut-butter", 20], ["cabbage", 80], ["raw-carrots", 60], ["cucumber", 60], ["soy-sauce", 10]]),
  d("Jacket potato & beans", "main", 60, "Bake the potato for an hour, or 10 minutes in a microwave.",
    [["baked-potato", 300], ["baked-beans", 220], ["lettuce", 40], ["tomatoes", 100], ["cucumber", 80], ["olive-oil", 5]]),
  d("Chickpea, quinoa & roast vegetables", "main", 35, "Roast the vegetables, toss with the rest and lemon.",
    [["chickpeas", 150], ["quinoa", 170], ["courgette", 100], ["pepper", 80], ["tomatoes", 80], ["pumpkin-seeds", 15], ["olive-oil", 8]], true),

  // snacks
  d("Apple & peanut butter", "snack", 2, "Slice the apple and dip.",
    [["apple", 180], ["peanut-butter", 20]]),
  d("Hummus, pitta & vegetables", "snack", 5, "Cut the pitta and vegetables into fingers.",
    [["hummus", 45], ["pitta", 64], ["raw-carrots", 70], ["pepper", 60]]),
  d("Soy yogurt & strawberries", "snack", 2, "Scatter the seeds over.",
    [["soy-yogurt", 180], ["strawberries", 120], ["pumpkin-seeds", 10]]),
  d("Edamame & an orange", "snack", 5, "Boil frozen edamame for a few minutes, with a pinch of chilli.",
    [["edamame", 110], ["orange", 140]]),
  d("Banana, almonds & soy milk", "snack", 1, "Nothing to make.",
    [["banana", 120], ["almonds", 15], ["soy-milk", 200]]),
  d("Crisp chickpeas & a pear", "snack", 30, "Roast the chickpeas with paprika until crisp; they keep a day.",
    [["chickpeas", 110], ["pear", 180], ["olive-oil", 3]], true),
  d("Rice cakes, peanut butter & banana", "snack", 2, "Spread, then slice the banana over.",
    [["rice-cakes", 18], ["peanut-butter", 20], ["banana", 120]]),
  d("Walnuts, raisins & clementines", "snack", 1, "Nothing to make.",
    [["walnuts", 15], ["raisins", 15], ["pumpkin-seeds", 10], ["clementine", 150]]),
  d("White bean dip & crispbread", "snack", 5, "Mash the beans with lemon and garlic.",
    [["white-beans", 100], ["crispbread", 20], ["tomatoes", 100], ["olive-oil", 5]]),
  d("Avocado & tomato crispbread", "snack", 5, "Mash the avocado on, tomato over it.",
    [["crispbread", 20], ["avocado", 50], ["tomatoes", 100], ["sunflower-seeds", 5]]),
  d("Rice cakes, avocado & tomato", "snack", 5, "Mash the avocado on, tomato over it.",
    [["rice-cakes", 27], ["avocado", 50], ["tomatoes", 100], ["pumpkin-seeds", 5]]),
  d("White beans & vegetable sticks", "snack", 5, "Mash the beans with lemon and garlic, and dip.",
    [["white-beans", 120], ["raw-carrots", 80], ["pepper", 80], ["olive-oil", 5]]),
  d("Strawberries, kiwi & seeds", "snack", 5, "Slice the fruit and scatter the seeds over.",
    [["strawberries", 150], ["kiwi", 70], ["pumpkin-seeds", 15], ["sunflower-seeds", 10]]),
  d("Greek yogurt & raspberries", "snack", 2, "Stir the berries through.",
    [["greek-yogurt", 200], ["raspberries", 120], ["almonds", 10]]),
  d("Cottage cheese & peach", "snack", 2, "Slice the peach over.",
    [["cottage-cheese", 180], ["peach", 150]]),
  d("Boiled egg, toast & tomatoes", "snack", 10, "Boil the egg for 7 to 9 minutes.",
    [["eggs", 50], ["bread", 40], ["tomatoes", 120]]),
  d("Banana & oat smoothie", "snack", 5, "Blend until smooth.",
    [["milk", 200], ["yogurt", 100], ["banana", 120], ["oats", 15]]),
  d("Cheese, crispbread & grapes", "snack", 2, "Nothing to make.",
    [["cheese", 25], ["crispbread", 20], ["grapes", 100]]),
  d("Tuna & cucumber crispbread", "snack", 5, "Mix the tuna with the yogurt and black pepper.",
    [["tuna", 70], ["yogurt", 30, "extra"], ["crispbread", 20], ["cucumber", 100]]),
  d("Small chicken wrap", "snack", 5, "Roll it up; it travels well.",
    [["chicken", 60], ["wrap", 60], ["lettuce", 30], ["tomatoes", 60]]),
  d("Yogurt, kiwi & walnuts", "snack", 2, "Slice the kiwi over.",
    [["yogurt", 200], ["kiwi", 140], ["walnuts", 10]]),
  d("Whey shake & banana", "snack", 2, "Shake the powder with the milk; the banana goes in or beside.",
    [["whey", 30], ["milk", 250], ["banana", 120]]),
  d("Soy shake & banana", "snack", 2, "Shake the powder with the soy milk; the banana goes in or beside.",
    [["soy-powder", 30], ["soy-milk", 250], ["banana", 120]])
];

/* What goes beside a dish: to fill a large meal, or for what the day still
   lacks. `with` are the meals it suits. */
const SIDES = [
  { name: "an apple", with: "breakfast main snack", foods: [["apple", 180]] },
  { name: "an orange", with: "breakfast main snack", foods: [["orange", 140]] },
  { name: "a banana", with: "breakfast main snack", foods: [["banana", 120]] },
  { name: "a pear", with: "main snack", foods: [["pear", 180]] },
  { name: "two kiwis", with: "breakfast main snack", foods: [["kiwi", 140]] },
  { name: "strawberries", with: "breakfast main snack", foods: [["strawberries", 150]] },
  { name: "a salad", with: "main", foods: [["lettuce", 50], ["tomatoes", 80], ["cucumber", 60], ["olive-oil", 5]] },
  { name: "broccoli", with: "main", foods: [["broccoli", 100]] },
  { name: "spinach", with: "main", foods: [["spinach", 90]] },
  { name: "bread", with: "breakfast main", foods: [["bread", 80]] },
  { name: "yogurt", with: "breakfast main snack", foods: [["yogurt", 170]] },
  { name: "Greek yogurt", with: "breakfast main snack", foods: [["greek-yogurt", 170]] },
  { name: "soy yogurt", with: "breakfast main snack", foods: [["soy-yogurt", 170]] },
  { name: "a glass of milk", with: "breakfast main snack", foods: [["milk", 250]] },
  { name: "a glass of soy milk", with: "breakfast main snack", foods: [["soy-milk", 250]] },
  { name: "edamame", with: "main snack", foods: [["edamame", 90]] },
  { name: "almonds", with: "breakfast main snack", foods: [["almonds", 25]] },
  { name: "walnuts", with: "breakfast main snack", foods: [["walnuts", 25]] },
  { name: "pumpkin seeds", with: "breakfast main snack", foods: [["pumpkin-seeds", 15]] }
];

function d(name, kinds, minutes, how, foods, keeps = false) {
  return { name, kinds: kinds.split(" "), minutes, how, foods: foods.map(([id, g]) => [id, g]), parts: foods.map(([id, , part]) => part || (FOODS[id] || {}).part), keeps };
}
const DISH_BY_NAME = new Map(MEAL_IDEAS.map(idea => [idea.name, idea]));

/* ============================== the index ================================ */

(function checkFoods() {
  const problem = msg => console.error("Food data: " + msg);
  const kinds = new Set(Object.values(DIETS).flatMap(d => d.allows));
  for (const [id, food] of Object.entries(FOODS)) {
    if (!kinds.has(food.kind)) problem(id + " has unknown kind " + food.kind);
    if (food.per100.length !== NUTRIENTS.length) problem(id + " has " + food.per100.length + " numbers, not " + NUTRIENTS.length);
    for (const c of food.contains) if (!LEAVE_OUT[c]) problem(id + " contains unknown " + c);
  }
  if (DISH_BY_NAME.size !== MEAL_IDEAS.length) problem("two dishes share a name");
  for (const idea of [...MEAL_IDEAS, ...SIDES])
    for (const [id] of idea.foods)
      if (!FOODS[id]) problem("\"" + idea.name + "\" uses unknown food " + id);
})();

/** What a list of [food id, grams] holds: an object of NUTRIENTS, and `produce`, its grams of vegetables and fruit. */
function totals(foods) {
  const sum = new Array(NUTRIENTS.length).fill(0);
  let produce = 0;
  for (const [id, g] of foods) {
    const food = FOODS[id];
    for (let i = 0; i < sum.length; i++) sum[i] += food.per100[i] * g / 100;
    if (food.part === "veg" || food.part === "fruit") produce += g;
  }
  const t = { produce };
  NUTRIENTS.forEach((k, i) => { t[k] = sum[i]; });
  return t;
}

/** What a list of [food id, grams] contains, in the order of LEAVE_OUT. */
const containsOf = foods => Object.keys(LEAVE_OUT).filter(k => foods.some(([id]) => FOODS[id].contains.includes(k)));

/** True when every food in the dish is allowed by the diet style and holds nothing left out. */
function fitsDiet(idea, diet, leaveOut = []) {
  const allows = DIETS[diet].allows;
  return idea.foods.every(([id]) => allows.includes(FOODS[id].kind) && !FOODS[id].contains.some(c => leaveOut.includes(c)));
}

/** What is left to leave out on a diet style: of LEAVE_OUT, what some food it allows contains. */
const leaveOutFor = diet => Object.keys(LEAVE_OUT).filter(k => Object.values(FOODS).some(f => DIETS[diet].allows.includes(f.kind) && f.contains.includes(k)));

/** "2 (100 g)", "3 slices", "150 g": how to show an amount of a food. One counted by its own name gives its weight too. */
function amountLabel(id, grams) {
  const unit = FOODS[id].unit;
  if (!unit) return grams + " g";
  const n = Math.round(grams / unit.grams);
  return unit.name ? n + " " + unit.name + (n === 1 ? "" : "s") : n + " (" + grams + " g)";
}
