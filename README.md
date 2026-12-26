# Until sunrise

> **How many warm crates can a solar cold room take at night?** Loading everything softens 19% of the tomatoes. Loading only what the ice can cool makes it 8%.

A solar cold room without a battery stores its cold as ice. By day the sun freezes plates under the roof, and at night the melting ice cools the crates. But the harvest comes in at sunset, warm from the field. How much of it should go in before the sun is back?

**[Load the room](https://harshpaswanpro.github.io/until-sunrise/)**

![A cold room with solar panels on a tomato farm at dusk](assets/farm.jpg)

**Play three evenings.** Look at the ice that is left, choose how many crates go in, and close the door. The night runs in front of you: the ice melts, crates change colour with their temperature, and at seven the truck comes. Then compare four rules.

![Two in the morning: the ice is gone and the room gets warmer](assets/night.jpg)
![Four rules for the same farm](assets/compare.jpg)

## Why I made it

Solar cold rooms for farms [store cold in plates instead of batteries](https://www.ashden.org/winners/ecozen-solutions), and [the guidelines for them](https://cdnbbsr.s3waas.gov.in/s3716e1b8c6cd17b771da77391355749f3/uploads/2025/02/202502111110376370.pdf) expect only about a tenth of the room to be loaded warm each day. In a good week a farmer picks much more than that. I wanted to know what is best to do with the rest.

## What it found

A room for about 5 tonnes, plates that hold 24 kWh of cold, 1,100 kg picked on an average evening, 300 simulated seasons of 20 days:

| Rule | Went soft | Hours a day without ice |
|---|---|---|
| Everything goes in tonight | 19% | 13 |
| Everything waits outside until sunrise | 13% | 0 |
| 500 kg every night, the rest at sunrise | 9% | 2 |
| As much as the ice can still cool, the rest at sunrise | 8% | 1 |

- **Filling the room at once was worse than leaving the whole harvest outside.** The ice runs out, and the new crates warm up the old ones.
- **A fixed number gets most of the gain.** Reading the ice adds only about one more point, so it is worth it only if the reading is already there.
- **With a small harvest (600 kg) everything can go in at once.** Then waiting is the mistake.
- **Plates twice as large help, but do not solve it.** With them "everything tonight" still loses about 12%, against 6% with the best rule.

![Soft tomatoes against the size of the harvest](assets/soft.png)

## How it works

- `src/night/model.py` is a heat balance in steps of half an hour. Heat comes from the walls, the warm crates and the breathing of the tomatoes. It leaves through the plates as long as there is ice or sun.
- Each harvest has its own temperature. Tomatoes age 2.4 times as fast for every 10 degrees, and that decides how many are soft when the truck comes after five days.
- The rule takes the ice that is left, subtracts what the walls and old crates need until 7 am, and divides the rest by the cold for one kilogram.
- `web/` runs the same model in the browser. A test checks that it matches Python.

```
pip install -e ".[dev]"
python -m night        # writes reports/, assets/soft.png and web/data.json
pytest -q
npm install && npm run build
```

## Limits

I had no measured data. The size of the plates and panels, the leaks and the ageing of the tomatoes are my guesses (`config.yml`). Door openings, humidity and the way air moves between stacked crates are left out, and stacked crates cool more slowly in the middle than here. A first real check would be a thermometer in one old crate and one new crate for a week, next to the reading of the plates.

A practice project by Harsh Paswan. Not connected to any company.

**[See all my projects](https://harshpaswanpro.github.io/)** in one room.
