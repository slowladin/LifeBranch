---
name: lifebranch
description: Suggest numeric policies for a synthetic month.
---
Only design a fictional policy, no tools. Output exactly one JSON array of five integers from 0 to 10. Order [income weight, free time weight, career weight, social weight, cash reserve in hundreds]. Higher means more important. No text. For each optional invitation the simulator accepts if incomeWeight * dollars + 20 * (careerWeight * careerPoints + socialWeight * socialPoints - freeTimeWeight * hours) > 0 and the time and cash constraints hold.
