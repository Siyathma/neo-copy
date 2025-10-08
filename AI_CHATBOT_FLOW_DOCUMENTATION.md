# AI Chatbot Flow - Complete User Input to Output

## Overview
When a user types something in the chat, it goes through a **two-tier processing system**: Local Pattern Matching (instant) → Gemini AI Fallback (intelligent).

---

## Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│ USER TYPES MESSAGE & PRESSES ENTER / CLICKS SEND               │
└─────────────────────────────────┬───────────────────────────────┘
                                  ↓
┌─────────────────────────────────────────────────────────────────┐
│ handleSend() Function (Line 1896)                              │
├─────────────────────────────────────────────────────────────────┤
│ 1. Add user message to chat history                            │
│    setMessages([...prev, { role: "user", text: input }])       │
│ 2. Clear input field                                            │
│ 3. Show loading indicator (typing animation)                   │
└─────────────────────────────────┬───────────────────────────────┘
                                  ↓
┌─────────────────────────────────────────────────────────────────┐
│ TIER 1: Local Pattern Matching                                 │
│ handleCommand(input) - Line 1367                                │
└─────────────────────────────────┬───────────────────────────────┘
                                  ↓
                    ┌─────────────┴─────────────┐
                    │  Pattern Match Check      │
                    └─────────────┬─────────────┘
                                  ↓
          ┌───────────────────────┴───────────────────────┐
          │                                               │
          ↓ MATCH FOUND                                   ↓ NO MATCH
┌─────────────────────────┐                    ┌─────────────────────────┐
│ Instant Local Response  │                    │ TIER 2: Gemini AI      │
├─────────────────────────┤                    ├─────────────────────────┤
│ • Off-topic redirect    │                    │ Build API Request       │
│ • Keyboard events       │                    │ (Lines 1920-2022)       │
│ • Digital pin control   │                    └───────────┬─────────────┘
│ • Servo control         │                                ↓
│ • Display text          │              ┌─────────────────────────────────┐
│ • PWM control           │              │ Gather Context:                 │
│ • Sensor reading        │              │ 1. User's age → complexity      │
│ • Workspace commands    │              │ 2. Current workspace XML        │
│ • Help/info requests    │              │ 3. Available blocks list        │
│ • Explain blocks        │              │ 4. User's actual question       │
│                         │              └──────────────┬──────────────────┘
│ ✅ Return response      │                             ↓
│    immediately          │              ┌─────────────────────────────────┐
└────────┬────────────────┘              │ Send to Gemini API              │
         │                               │ POST to:                        │
         │                               │ gemini-2.0-flash:               │
         │                               │ generateContent                 │
         │                               └──────────────┬──────────────────┘
         │                                              ↓
         │                               ┌─────────────────────────────────┐
         │                               │ Gemini Processes Request        │
         │                               │ • Analyzes workspace            │
         │                               │ • Understands user intent       │
         │                               │ • Generates response            │
         │                               │ • Returns text or XML           │
         │                               └──────────────┬──────────────────┘
         │                                              ↓
         │                               ┌─────────────────────────────────┐
         │                               │ Parse Gemini Response           │
         │                               │ (Lines 2045-2148)               │
         │                               └──────────────┬──────────────────┘
         │                                              ↓
         │                                 ┌────────────┴──────────────┐
         │                                 │ Response Type Check       │
         │                                 └────────────┬──────────────┘
         │                                              ↓
         │                   ┌──────────────────────────┼──────────────────────────┐
         │                   │                          │                          │
         │         ↓ "OFF_TOPIC_REDIRECT"      ↓ Contains XML              ↓ Text Only
         │   ┌──────────────────┐       ┌──────────────────┐      ┌──────────────────┐
         │   │ Show redirect    │       │ Extract & Parse  │      │ Format & Display │
         │   │ message          │       │ XML blocks       │      │ text response    │
         │   └────────┬─────────┘       └────────┬─────────┘      └────────┬─────────┘
         │            │                          │                         │
         │            ↓                          ↓                         │
         │   ┌─────────────────┐  ┌─────────────────────────┐             │
         │   │ Redirect to     │  │ Update Blockly          │             │
         │   │ robot topics    │  │ Workspace               │             │
         │   └────────┬────────┘  │ • Clear workspace       │             │
         │            │            │ • Parse XML DOM         │             │
         │            │            │ • Add blocks            │             │
         │            │            │ • Render                │             │
         │            │            └────────┬────────────────┘             │
         │            │                     ↓                              │
         │            │            ┌─────────────────┐                     │
         │            │            │ Show success    │                     │
         │            │            │ message         │                     │
         │            │            └────────┬────────┘                     │
         └────────────┴─────────────────────┴──────────────────────────────┘
                                   ↓
         ┌─────────────────────────────────────────────────────────────┐
         │ Display AI Response in Chat                                 │
         │ • Format markdown-style text                                │
         │ • Apply age-appropriate styling                             │
         │ • Add timestamp                                              │
         │ • Stop loading indicator                                     │
         └─────────────────────────────────────────────────────────────┘
```

---

## Detailed Breakdown

### STEP 1: User Input Processing

**Location:** `handleSend()` function (Lines 1896-1912)

```javascript
const handleSend = async (e) => {
  if (e && e.preventDefault) e.preventDefault();
  if (!input.trim()) return; // Ignore empty input

  // Add user message to chat
  const userMessage = { role: "user", text: input };
  setMessages((prev) => [...prev, userMessage]);
  
  // Clear input field
  setInput("");
  
  // Show loading (typing indicator)
  setLoading(true);

  // Try local pattern matching first
  const localResponse = handleCommand(input);
```

**What Happens:**
1. User's message added to chat history
2. Input field cleared
3. Typing animation starts
4. Local pattern check begins

---

### STEP 2: TIER 1 - Local Pattern Matching

**Location:** `handleCommand()` function (Lines 1367-1894)

**Pattern Categories Checked:**

#### 1. Off-Topic Detection (Lines 1372-1374)
```javascript
if (isOffTopic(text)) {
  return generateRedirectResponse(text);
}
```

**Keywords Detected:**
- recipe, cooking, food, weather, news, sports, movie, music, travel, shopping, health, etc.

**Example:**
- **Input:** "What's the weather today?"
- **Output:** Redirect message suggesting robot programming topics

---

#### 2. Keyboard Event Creation (Lines 1389-1416)
```regex
/add\s+keyboard\s+event\s+(?:for\s+)?(?:the\s+)?(up|down|left|right|space|a-z|0-9)/i
```

**Example:**
- **Input:** "add keyboard event for space"
- **Output:** 
  ```
  ✅ Keyboard Event Added!
  
  Added keyboard event block:
  • Trigger: Press SPACE key
  • Type: keyboard when custom key pressed
  • Ready: Connect action blocks to this event!
  ```

---

#### 3. Digital Pin Control (Lines 1471-1479)
```regex
/(?:set|add)\s+digital\s+pin\s+(?:to\s+)?(\d+)\s+(high|low)/i
```

**Example:**
- **Input:** "set digital pin 13 high"
- **Action:** Creates `magicbit_set_digital` block with PIN=13, LEVEL=HIGH
- **Output:** "✅ Block Added - Added `set digital pin 13 to HIGH` block"

---

#### 4. Servo Control (Lines 1523-1531)
```regex
/set\s+servo\s+(?:on\s+)?pin\s+(\d+)\s+angle\s+(\d+)/i
```

**Example:**
- **Input:** "set servo on pin 15 angle 90"
- **Action:** Creates `magicbit_set_servo` block with PIN=15, ANGLE=90
- **Output:** "✅ Block Added"

---

#### 5. Display Text (Lines 1578-1587)
```regex
/display text ["']?(.+?)["']? at x (\d+) y (\d+)/
```

**Example:**
- **Input:** "display text Hello at x 10 y 20"
- **Action:** Creates `magicbit_display_text` block
- **Output:** "✅ Block Added"

---

#### 6. Workspace Commands (Lines 1623-1631)

**Commands:**
- `clear`, `clear all`, `reset` → Clears entire workspace
- `show blocks` → Shows block count and XML
- `magicbit blocks` → Lists available blocks
- `help` → Shows command reference

---

#### 7. Delegated to Gemini (Returns `null`)

These patterns trigger Gemini API call:
- `debug`, `why doesn't it work`, `what's wrong` (Lines 1377-1380)
- `hint`, `help me`, `stuck` (Lines 1419-1422)
- `not working`, `not blinking`, `problem` (Lines 1383-1386)

---

### STEP 3: TIER 2 - Gemini AI Fallback

**When:** `handleCommand()` returns `null` (no local pattern matched)

**Location:** Lines 1914-2164

#### 3A: Gather Context (Lines 1920-1926)

```javascript
// Get current workspace XML
const currentXML = getCurrentWorkspaceXML();
const currentXMLString = currentXML ? Blockly.Xml.domToText(currentXML) : "No existing blocks";

// Get user complexity level for age-appropriate responses
const complexity = getResponseComplexity(); // 'simple', 'intermediate', or 'advanced'
```

**Context Gathered:**
1. **User Age** → Complexity Level
   - < 12 years = `'simple'`
   - 12-15 years = `'intermediate'`
   - 15+ years = `'advanced'`

2. **Current Workspace** → XML string of all existing blocks

3. **Block List** → Complete list of available Magicbit blocks with parameters

4. **User Input** → The actual question

---

#### 3B: Build Gemini API Payload (Lines 1927-2022)

```javascript
const payload = {
  contents: [{
    role: "user",
    parts: [{
      text: `[SYSTEM PROMPT]`
    }]
  }],
  generationConfig: {
    temperature: 0.2,      // Low = consistent responses
    maxOutputTokens: 2000  // Max response length
  }
};
```

---

## THE COMPLETE PROMPT SENT TO GEMINI

```
You are a Blockly assistant for Magicbit robot programming ONLY.

**CRITICAL: If the user asks about anything OTHER than robot programming 
(like recipes, weather, news, games, etc.), respond with exactly this message:**
"OFF_TOPIC_REDIRECT"

**USER AGE COMPLEXITY LEVEL: [simple|intermediate|advanced]**

**RESPONSE STYLE EXAMPLES:**

For 'simple' (under 12):
- Use friendly, encouraging language
- "When Up key pressed → Move forward at 50%. Both wheels go forward 
   at the same time, making the robot move straight ahead."

For 'intermediate' (12-15):
- Use balanced language with some technical detail
- Include explanations with moderate complexity

For 'advanced' (15+):
- Use concise, technical language
- "Why doesn't it move? Smallest fix: change turn-left block to forward 50%."
- "Checklist (3): battery on, Live focus, key=Up."

**ADAPT YOUR RESPONSE STYLE TO THE COMPLEXITY LEVEL ABOVE.**

**Available Magicbit blocks:**
[COMPLETE BLOCK LIST - 30+ blocks with all parameters]

**Current workspace XML:**
[USER'S CURRENT BLOCKS AS XML STRING]

**User request:** [USER'S ACTUAL QUESTION]

**DEBUG FUNCTIONALITY:**
- For debug requests: Analyze workspace XML, check for issues, 
  provide solutions. Respond with TEXT explanations, NOT XML.

**HINT FUNCTIONALITY:**
- For hints: Progressive guidance based on workspace state. 
  TEXT explanations, NOT XML.

**IMPORTANT RULES:**
1. ONLY help with Magicbit robot programming
2. Use Magicbit blocks + Standard Blockly control blocks
3. ENCOURAGE: controls_repeat_ext, controls_whileUntil, controls_if
4. For user input: keyboard_when_key_pressed or keyboard_when_custom_key_pressed
5. Off-topic → respond "OFF_TOPIC_REDIRECT"
6. Debug/hints → TEXT explanations, NOT XML

**LED BLINKING PATTERNS:**
- User-triggered: keyboard_when_custom_key_pressed(SPACE) + controls_repeat_ext
- Continuous: controls_whileUntil(true) + controls_repeat_ext
- Sequence: HIGH → delay(0.5) → LOW → delay(0.5)
- Use pin 13, delay 0.5s
- DO NOT use "controls_forever" - use "controls_whileUntil"

**CRITICAL XML REQUIREMENTS:**
- For block creation: Return ONLY XML code
- NO explanatory text before/after XML
- NO markdown code blocks (no ```xml)
- Start with <xml> end with </xml>
- Format: <xml xmlns="https://developers.google.com/blockly/xml">...</xml>

**RESPONSE FORMATTING:**
- 'simple': Friendly, encouraging, clear explanations
- 'intermediate': Balanced, some technical detail
- 'advanced': Concise, technical, minimal explanation
```

---

#### 3C: Send API Request (Lines 2033-2043)

```javascript
const res = await fetch(url, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
});

if (!res.ok) throw new Error(`Gemini error: ${res.status}`);

const data = await res.json();
const aiAnswer = data.candidates?.[0]?.content?.parts?.[0]?.text;
```

**API Details:**
- **Endpoint:** `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`
- **Method:** POST
- **Model:** Gemini 2.0 Flash
- **Temperature:** 0.2 (consistent, predictable responses)
- **Max Tokens:** 2000

---

#### 3D: Process Gemini Response (Lines 2045-2148)

**Three Response Types:**

##### Type 1: Off-Topic Redirect (Lines 2055-2059)
```javascript
if (aiAnswer.trim() === "OFF_TOPIC_REDIRECT") {
  setMessages([...prev, { role: "ai", text: generateRedirectResponse(input) }]);
  return;
}
```

**Example Output:**
```
🤖 I'm your Magicbit robot programming assistant!

I can help you with robot programming, not weather.

Instead of "What's the weather?", try asking:
• "Make my robot move forward when I press up"
• "Debug my blocks"
```

---

##### Type 2: XML Blocks (Lines 2061-2143)

**XML Detection Logic:**
1. Check for ```xml code blocks
2. Check for generic ``` blocks starting with `<xml`
3. Check if response starts with `<xml`
4. Search for `<xml...>...</xml>` anywhere in response

**If XML Found:**
```javascript
const updateResult = replaceWorkspaceWithXML(extractedXml);

if (updateResult) {
  setMessages([...prev, { 
    role: "ai", 
    text: "✅ Workspace updated with new blocks!" 
  }]);
}
```

**Example:**
- **User:** "LED blink 3 times"
- **Gemini Returns:** XML with keyboard event + repeat loop + LED HIGH/LOW sequence
- **Result:** Blocks added to workspace
- **Message:** "✅ Workspace updated with new blocks!"

---

##### Type 3: Text Response (Lines 2144-2148)

```javascript
setMessages([...prev, { role: "ai", text: aiAnswer }]);
```

**Used For:**
- Debug analysis
- Hints
- Explanations
- General assistance

**Example:**
- **User:** "debug my blocks"
- **Gemini Analyzes Workspace**
- **Output:**
  ```
  🔍 Debug Analysis
  
  Issue Identified: Missing event trigger mechanism
  
  Problem: You have action blocks but no keyboard event to start them.
  
  Solution: Add keyboard_when_key_pressed for arrow keys
  
  Quick Fix: Try "add keyboard event for space key"
  ```

---

### STEP 4: Format & Display Response

**Location:** `formatAIMessage()` function (Lines 302-388)

**Formatting Applied:**

1. **Headers:** `**Text**` → Large bold with underline
2. **Bullet Points:** `- Text` → Custom bullet styling
3. **Numbered Lists:** `1. Text` → Custom number styling
4. **Code:** `` `code` `` → Inline code blocks
5. **Bold:** `**text**` → Strong emphasis
6. **Links:** Styled hyperlinks

**Example Input (from Gemini):**
```
**Debug Analysis**

**Issue Found:**
- Missing keyboard event
- Motor speed is 0%

**Fix:**
1. Add keyboard event
2. Increase motor speed to 50%

Try: `keyboard_when_key_pressed`
```

**Rendered Output:**
```
🔍 Debug Analysis          (styled as large header)

Issue Found:               (styled as subheader)
• Missing keyboard event   (custom bullet)
• Motor speed is 0%        (custom bullet)

Fix:                       (styled as subheader)
1. Add keyboard event      (custom numbered)
2. Increase motor speed    (custom numbered)

Try: keyboard_when_key_pressed  (code block styling)
```

---

## Real-World Examples

### Example 1: Simple Block Creation

**User Input:** `"add keyboard event for space"`

**Flow:**
```
handleSend() 
  → handleCommand() 
    → Pattern match: keyboard event regex ✓
      → addBlockToWorkspace("keyboard_when_custom_key_pressed", { CUSTOM_KEY: "space" })
        → Block created in workspace
          → Return: "✅ Keyboard Event Added!"
            → Display in chat (instant, no API call)
```

**Time:** ~50ms (instant)

---

### Example 2: Complex Robot Program

**User Input:** `"make robot move forward when up arrow pressed"`

**Flow:**
```
handleSend()
  → handleCommand()
    → No pattern match (complex sentence)
      → Return null
        → Gather context:
          - Age: 13 → complexity = 'intermediate'
          - Workspace XML: "<xml>...</xml>" (current blocks)
          - Block list: [all available blocks]
        → Build prompt
          → POST to Gemini API
            → Gemini processes:
              - Understands intent: movement + keyboard control
              - Creates XML with:
                1. keyboard_when_key_pressed (UP)
                2. magicbit_motor (LEFT, FWD, 50)
                3. magicbit_motor (RIGHT, FWD, 50)
            → Returns XML
              → Extract XML from response
                → replaceWorkspaceWithXML()
                  → Workspace updated
                    → Display: "✅ Workspace updated with new blocks!"
```

**Time:** ~2-3 seconds (API call)

---

### Example 3: Debug Request

**User Input:** `"why doesn't my LED blink?"`

**Flow:**
```
handleSend()
  → handleCommand()
    → Pattern: "why" + "doesn't" detected
      → Return null (delegate to Gemini)
        → Gather context:
          - Workspace XML shows: LED blocks but NO keyboard event
        → Gemini analyzes:
          - Missing trigger mechanism
          - Action blocks disconnected
        → Returns TEXT response (no XML):
          "🔍 Debug Analysis
           
           Issue: Missing keyboard event to trigger LED.
           
           Fix: Add keyboard_when_custom_key_pressed block."
            → Display formatted text in chat
```

**Time:** ~2-3 seconds

---

### Example 4: Off-Topic Question

**User Input:** `"what's the weather?"`

**Flow:**
```
handleSend()
  → handleCommand()
    → isOffTopic() checks keywords
      → "weather" detected ✓
        → generateRedirectResponse()
          → Return redirect message (instant, no API call)
            → Display: "I'm your robot programming assistant..."
```

**Time:** ~50ms (instant)

---

## Response Time Comparison

| Type | Response Time | API Call? |
|------|--------------|-----------|
| Local Pattern Match | ~50ms | ❌ No |
| Gemini AI (Block Creation) | ~2-3s | ✅ Yes |
| Gemini AI (Debug/Hint) | ~2-3s | ✅ Yes |
| Off-Topic Redirect | ~50ms | ❌ No |
| Error Handling | ~50ms | ❌ No |

---

## Console Logging (for Debugging)

The chatbot logs extensively for debugging:

```javascript
// Request logging
console.log("🤖 AI API Request Details:");
console.log("📡 URL:", url);
console.log("📝 User Input:", input);
console.log("🔧 Current Workspace XML:", currentXMLString);
console.log("📦 Request Payload:", JSON.stringify(payload, null, 2));
console.log("⏰ Request Timestamp:", new Date().toISOString());

// Response logging
console.log("📡 API Response Status:", res.status, res.statusText);
console.log("⏰ Response Timestamp:", new Date().toISOString());
console.log("📦 Raw API Response:", JSON.stringify(data, null, 2));
console.log("🤖 AI Answer:", aiAnswer);

// XML processing logging
console.log("🔍 Looking for ```xml code blocks...");
console.log("🔍 Extracted XML from ```xml block:", extractedXml);
console.log("🔍 XML extraction successful!");
```

---

## Error Handling

```javascript
try {
  // API call
} catch (err) {
  console.error("❌ AI API Error:", err);
  console.error("❌ Error Details:", {
    message: err.message,
    stack: err.stack,
    timestamp: new Date().toISOString(),
    userInput: input
  });
  
  setMessages([...prev, { 
    role: "ai", 
    text: "⚠️ Sorry, an AI error occurred. Please try again later." 
  }]);
}
```

---

## Summary

**Two-Tier System:**
1. **TIER 1 (Local):** Instant responses for common patterns (50ms)
2. **TIER 2 (Gemini):** Intelligent AI for complex requests (2-3s)

**Key Features:**
- Age-adaptive responses (simple/intermediate/advanced)
- Workspace-aware (knows current blocks)
- Context-rich prompts (includes block list, complexity, workspace state)
- Dual response types (XML blocks or formatted text)
- Comprehensive error handling
- Extensive debugging logs

**User Experience:**
- Fast responses for common commands
- Intelligent understanding for complex requests
- Visual feedback (loading, typing indicator)
- Formatted, readable responses
- Workspace integration (blocks added automatically)

