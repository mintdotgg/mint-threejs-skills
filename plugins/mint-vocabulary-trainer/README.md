# Vocabulary Trainer: Learn English, Spanish & More in 3D by Mint

"Teach me five Spanish words for the kitchen." A kettle turns in the chat, Claude says what it is called, uses it in a sentence and asks you something about it. After five words it asks them all again. 280 everyday objects, any language that Claude speaks. No account, no API key and no payment.

In the Claude apps open **Plugins** and search for "vocabulary". If the plugin's page does not say **Connected** under **Connectors** after you have added it, press **Connect** there once. In Claude Code:

```
/plugin install mint-vocabulary-trainer --marketplace mintdotgg/mint-threejs-skills
```

## Ask for it

- "Teach me five Spanish words for the kitchen."
- "I am learning English. Test me: tools."
- "Let's play I spy in French. Animals, please, I am a beginner."
- "My son is 5 and we speak German at home. Show him animals in English."
- "I have to describe objects in my B1 exam. Practice with me."
- "Here are my words from yesterday: ..."

## What is inside

| Part | What it does |
| --- | --- |
| Skill `vocabulary-trainer` | Rounds of five words, tests, corrections, seven games, words for children, a line to keep for next time |
| List `objects.md` | 280 objects in 20 themes, from the kitchen to the museum, with words that go with each. We looked at every one: it shows what the word says |
| Connector `mint-free-models` | Opens an object in the 3D viewer. It also searches more than 700 free models |

The objects are CC0 models by Kenney, Poly Haven, Quaternius and the Smithsonian. The viewer shows their English names: a word card for people who learn English, a small help for everybody else.

## Good to know

- Claude reads and writes, it does not hear you. For pronunciation use a dictionary with sound.
- Claude forgets a chat when it ends. At the end it gives you a line with your words; paste it next time.
- Claude can be wrong about a gender or a rare word. If it matters, look it up.

## What it sends, fetches and runs

- **Sent:** the name of an object that Claude opens, and the words it searches for, go to `https://mcp.mint.gg/mcp/library`, with the name and version of the app. Your conversation is not sent, nor the language you learn.
- **Fetched:** the 3D model and its picture, from `https://mint.gg`.
- **Counted:** which tool was used, whether it found something and which model was opened, under a random session number, for up to seven years. Never the words you search for. [Privacy](https://docs.mint.gg/privacy)
- **Run:** nothing by itself. There are no hooks, no scripts and no background processes.

A word is missing or wrong? [Open an issue](https://github.com/mintdotgg/mint-threejs-skills/issues) or write to hello@mint.gg.
