# 3D Museum: Dinosaurs, Fossils, Art and Inventions by Mint

Ask Claude for a dire wolf, and its skull turns in front of you in the chat. 98 real objects from the Smithsonian's museums, scanned in 3D, with the stories that the museum's own records tell. No account, no API key and no payment.

In the Claude apps open **Plugins** and search for "Mint". If the plugin's page does not say **Connected** under **Connectors** after you have added it, press **Connect** there once. In Claude Code it stands in the marketplace `mintdotgg/mint-threejs-skills`.

## Ask for it

- "Show me a dinosaur."
- "Give me a tour: how did people learn to use electricity?"
- "What did Lincoln look like before the war and near its end?"
- "Ask me a riddle about something in the museum."
- "Plan 45 minutes about fossils for my sixth grade, with a worksheet."

## What you will meet

Amelia Earhart's flight suit. Charlie Parker's saxophone. The orange plane that was the first to fly faster than sound. Abraham Lincoln's own invention, and his face in 1860 and in 1865. One of John Deere's first plows. A Triceratops, a megalodon tooth, a fossil that was named as a new dinosaur and was only a sick one. Buddhas from a cave temple of the sixth century. A jar signed by an enslaved potter in a state that forbade him to write. An apron with a rhyme on it that the museum's record does not mention.

## What is inside

| Part | What it does |
| --- | --- |
| Skill `3d-museum` | Opens the objects, tells their stories, knows twelve tours, and writes riddles, lessons and worksheets |
| List `collection.md` | The 98 objects with age, place, maker or finder and real size, as far as the record gives them, a link to the museum's record, and the story |
| Connector `mint-free-models` | Opens a model in the 3D viewer. It also searches more than 600 other free models |

## Where the facts come from

From the open records of the National Museum of Natural History, the National Museum of American History, the National Museum of African American History and Culture, the National Portrait Gallery, the Smithsonian American Art Museum, the National Museum of Asian Art, the National Museum of African Art, Cooper Hewitt, the National Air and Space Museum and the National Postal Museum, read on December 30, 2026, and from looking at every scan. A few sentences are common knowledge that no record mentions. Records and scans are CC0, free for any use. We wrote the stories in our own words; each has the link to its record, so you can check them. Ages in years are the usual spans of the ages that the records name.

This plugin is made by Mint. It is not made, checked or endorsed by the Smithsonian Institution.

## What it sends, fetches and runs

- **Sent:** the name of an object that Claude opens, and the words it searches for, go to `https://mcp.mint.gg/mcp/library`, with the name and version of the app. Your conversation is not sent.
- **Fetched:** the 3D model and its picture, from `https://mint.gg`.
- **Counted:** which tool was used, whether it found something and which model was opened, under a random session number, for up to seven years. Never the words you search for. [Privacy](https://docs.mint.gg/privacy)
- **Run:** nothing by itself. There are no hooks, no scripts and no background processes.

A fact is wrong or something is missing? [Open an issue](https://github.com/mintdotgg/mint-threejs-skills/issues) or write to hello@mint.gg.
