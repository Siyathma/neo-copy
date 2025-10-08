# AI Chatbot Implementation Guide - MagicbitNeo

## Table of Contents
1. [Overview](#overview)
2. [File Structure](#file-structure)
3. [Chatbot Behavior](#chatbot-behavior)
4. [API Integration](#api-integration)
5. [Prompts & System Instructions](#prompts--system-instructions)
6. [Command Patterns](#command-patterns)
7. [Features](#features)
8. [Technical Architecture](#technical-architecture)

---

## Overview

The MagicbitNeo AI Chatbot is an educational assistant built specifically for helping users program Magicbit robots using Blockly visual programming. The chatbot uses Google's **Gemini 2.0 Flash** AI model to provide intelligent, age-appropriate assistance.

### Key Characteristics
- **Purpose-Built**: Only handles robot programming queries, redirects off-topic questions
- **Age-Adaptive**: Adjusts response complexity based on user age (simple/intermediate/advanced)
- **Block-Based**: Creates and manipulates Blockly blocks directly in the workspace
- **Progressive Hints**: Provides escalating levels of help (Hint Level 1 → 2 → 3 Reveal)
- **Debug Analysis**: Analyzes workspace for common issues and provides specific fixes

---

## File Structure

### Main Files

#### 1. `components/AI/chatbot.jsx` (2,433 lines)
**Primary implementation** - The active, modern chatbot with full features.

**Key Components:**
- React component with state management
- Gemini API integration
- Workspace manipulation functions
- Command pattern matching
- UI rendering with expand/collapse states

#### 2. `components/AI/chatbot.css` (1,028 lines)
**Styling** - Modern, responsive design with animations.

**Key Styles:**
- Three states: image-only, header-only, expanded
- Message bubbles with formatting
- Smart chips for quick actions
- Typing indicators
- Helper tooltips and bubbles

#### 3. `components/AI/AI.jsx.disabled` (383 lines)
**Legacy implementation** - Simpler version, currently disabled.

**Differences from active chatbot:**
- Basic UI without expand/collapse
- Limited command patterns
- No age-adaptive responses
- No progressive hints system

---

## Chatbot Behavior

### Three Display States

#### 1. **Image-Only State** (Collapsed)
- Shows chatbot avatar with gentle bounce animation
- Helper bubble: "Need a hand? Looks like I can help you out!"
- Launcher label: "Ask Neo" with pulsing dot
- Click to expand to full chatbot

#### 2. **Header-Only State**
- Minimal header bar with avatar
- Quick collapse option
- (Less commonly used)

#### 3. **Expanded State** (Full Chat)
- Complete chat interface with messages
- Smart chips for quick actions
- Input area with text entry
- Message history with formatting

### User Interaction Flow

```
User clicks avatar → Chatbot expands → Smart chips appear
↓
User types/clicks command → Local pattern check → Gemini API (if no match)
↓
Response generated → Blocks added OR text explanation shown
```

### Age-Adaptive Responses

The chatbot adjusts its language based on user age:

| Age Group | Complexity | Language Style | Example |
|-----------|-----------|----------------|---------|
| < 12 years | Simple | Friendly, encouraging, minimal technical terms | "Your blocks need a keyboard event to start them!" |
| 12-15 years | Intermediate | Balanced, some technical detail | "Missing event trigger mechanism. Add keyboard_when_key_pressed..." |
| 15+ years | Advanced | Concise, technical, professional | "Root cause: Missing event trigger. Execution path blocked." |

Age is retrieved from:
1. `userAge` prop
2. `userData.age` (UserContext)
3. `registrationData.age` (UserContext)
4. `localStorage.getItem("age")` (fallback)

---

## API Integration

### API Details

**Provider:** Google Generative AI  
**Model:** `gemini-2.0-flash`  
**Endpoint:** `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`  
**API Key:** `AIzaSyD2o7sXV8577lISSvLVG4YbQkXdNM5zh-Q` *(Note: Should be moved to environment variable)*

### Request Configuration

```javascript
{
  contents: [{
    role: "user",
    parts: [{
      text: `[System Prompt + User Request]`
    }]
  }],
  generationConfig: {
    temperature: 0.2,      // Low for consistent, predictable responses
    topK: 40,
    topP: 0.95,
    maxOutputTokens: 2048  // Up to 2000 tokens for complex responses
  }
}
```

### Response Handling

The chatbot processes responses in this order:

1. **Off-Topic Detection**: Check for "OFF_TOPIC_REDIRECT" signal
2. **XML Extraction**: Look for Blockly XML in response
   - Check for ```xml code blocks
   - Check for generic ``` blocks
   - Check for raw `<xml>` tags
3. **Workspace Update**: Replace/update blocks if XML found
4. **Text Display**: Show formatted text response if no XML

---

## Prompts & System Instructions

### Core System Prompt (Sent with Every Request)

```
You are a Blockly assistant for Magicbit robot programming ONLY.

**CRITICAL: If the user asks about anything OTHER than robot programming 
(like recipes, weather, news, games, etc.), respond with exactly this message:**
"OFF_TOPIC_REDIRECT"

**USER AGE COMPLEXITY LEVEL: [simple|intermediate|advanced]**

**Available Magicbit blocks:**
[Complete block list with parameters]

**Current workspace XML:**
[Current blocks in workspace]

**User request:** [User's actual question]
```

### Block List Provided to AI

The chatbot provides Gemini with this comprehensive block reference:

#### Digital Control
- `magicbit_set_digital(PIN, LEVEL)` - Sets digital pin HIGH/LOW
- `magicbit_clear_display()` - Clears OLED display

#### Display
- `magicbit_display_text(TEXT, X, Y)` - Writes text on OLED

#### Analog Control
- `magicbit_set_pwm(PIN, VALUE)` - Sets PWM duty (0-255)
- `magicbit_set_servo(PIN, ANGLE)` - Sets servo angle (0-180°)
- `magicbit_read_analog(PIN)` - Reads analog value

#### Sensors
- `magicbit_touch(PIN)` - Reads touch sensor
- `magicbit_read_button(BUTTON)` - Reads LEFT/RIGHT button
- `magicbit_ultrasonic(PIN)` - Reads distance
- `magicbit_read_humidity(PIN)` - Reads humidity

#### Output
- `magicbit_neopixel_rgb(PIN, R, G, B)` - Sets NeoPixel color
- `magicbit_play_tone(PIN, FREQUENCY, DURATION)` - Plays tone

#### Motion
- `magicbit_motor(SIDE, DIR, SPEED)` - Controls LEFT/RIGHT motor FWD/BWD at speed %

#### Control
- `delay_block(DELAY)` - Delay in seconds

#### Keyboard Events
- `keyboard_when_key_pressed(KEY)` - Arrow keys (up/down/left/right)
- `keyboard_when_custom_key_pressed(CUSTOM_KEY)` - Custom keys (a, space, 1, etc.)

#### Control Blocks (Encouraged)
- `controls_repeat_ext(TIMES)` - Repeat N times
- `controls_whileUntil(WHILE)` - While loop
- `controls_if(IF, THEN, ELSE)` - Conditional logic
- `logic_compare(OP, A, B)` - Comparisons
- `procedures_defnoreturn(NAME, STATEMENTS)` - Define functions

### Special Instructions for AI

#### Debug Functionality
```
For debug requests (like "debug", "why doesn't it work", "what's wrong"):
- Analyze the current workspace XML for common issues
- Check for missing keyboard events, disconnected blocks, invalid parameters
- Provide specific, actionable solutions based on complexity level
- Respond with helpful text explanations, NOT XML blocks
```

#### Hint Functionality
```
For hint requests (like "hint", "help me", "stuck"):
- Provide progressive hints based on current workspace state
- Start with basic guidance and escalate to more detailed help
- Adapt hints to user's complexity level
- Respond with helpful text explanations, NOT XML blocks
```

#### LED Blinking Patterns
```
For LED blinking requests:
- User-triggered: keyboard_when_custom_key_pressed(SPACE) + controls_repeat_ext(N)
- Continuous: controls_whileUntil(true) + controls_repeat_ext(N)
- Simple one-time: keyboard_when_custom_key_pressed(SPACE) + direct sequence
- Sequence: HIGH → delay(0.5) → LOW → delay(0.5) → repeat N times
- Use pin 13, delay 0.5 seconds
- Generate complete XML with proper closing tags
- DO NOT use "controls_forever" - use "controls_whileUntil" instead
```

#### XML Response Format
```
For block creation requests:
- Return ONLY the XML code
- Do NOT include explanatory text before or after XML
- Do NOT wrap XML in markdown code blocks
- Start directly with <xml> and end with </xml>
- Example: <xml xmlns="https://developers.google.com/blockly/xml">...</xml>
```

---

## Command Patterns

### Local Pattern Matching (Fast Response)

The chatbot first checks for these patterns locally before calling Gemini:

#### 1. Off-Topic Detection
```javascript
Keywords: recipe, cooking, food, weather, news, sports, movie, music, 
          travel, shopping, health, relationship, homework, game, joke, etc.
Response: Redirect to robot programming
```

#### 2. Keyboard Events
```regex
/add\s+keyboard\s+event\s+(?:for\s+)?(?:the\s+)?(up|down|left|right|space|a-z|0-9)/i
Action: Adds keyboard_when_key_pressed or keyboard_when_custom_key_pressed
```

#### 3. Digital Pin Control
```regex
/(?:set|add)\s+digital\s+pin\s+(?:to\s+)?(\d+)\s+(high|low)/i
Action: Adds magicbit_set_digital block
```

#### 4. Servo Control
```regex
/set\s+servo\s+(?:on\s+)?pin\s+(\d+)\s+angle\s+(\d+)/i
Action: Adds magicbit_set_servo block
```

#### 5. Display Text
```regex
/display text ["']?(.+?)["']? at x (\d+) y (\d+)/
Action: Adds magicbit_display_text block
```

#### 6. PWM Control
```regex
/set\s+pwm\s+pin\s+(\d+)\s+as\s+(\d+)/i
Action: Adds magicbit_set_pwm block
```

#### 7. Sensor Reading
```regex
/read\s+analog\s+pin\s+(\d+)/i
/sense\s+touch\s+on\s+pin\s+(\d+)/i
/read\s+button\s+(left|right)/i
/read\s+ultrasonic\s+(?:at\s+)?pin\s+(\d+)/i
```

#### 8. Workspace Commands
```javascript
"clear", "clear all", "reset" → Clears workspace
"show blocks", "current blocks" → Shows block count and XML
"magicbit blocks", "list blocks" → Shows available blocks
```

#### 9. Help & Info
```javascript
"help", "what can you do" → Shows command reference
"what are you", "who are you" → Shows chatbot purpose
"explain" → Explains current workspace blocks
```

#### 10. Debug & Hints (Delegated to Gemini)
```javascript
"debug", "why doesn't it work", "what's wrong" → Gemini analyzes workspace
"hint", "help me", "stuck" → Gemini provides progressive hints
```

### Gemini AI Fallback

If no local pattern matches, the request goes to Gemini with:
- Current workspace XML
- Full block list with parameters
- User's complexity level
- Specific instructions for the request type

---

## Features

### 1. Smart Chips (Quick Actions)

Five smart chips appear when chatbot is expanded:

| Chip | Action | Description |
|------|--------|-------------|
| 🔍 Debug | `"debug my blocks"` | Analyzes workspace for issues |
| 💡 Hint {N} | `"give me a hint"` | Progressive hints (Level 1→2→3) |
| 📚 Explain | `"explain these blocks"` | Explains what blocks do |
| ❓ Help | `"help"` | Shows command reference |
| 🔄 Refresh | Reset chat | Clears messages, starts fresh |

### 2. Progressive Hint System

The chatbot provides escalating levels of help:

#### Hint Level 1 (Gentle Nudge)
- "You need a keyboard event block to detect key presses"
- Basic direction without giving away the solution

#### Hint Level 2 (More Specific)
- "Add a motor block! Set both LEFT and RIGHT motors to FWD at 50% speed"
- Specific guidance on what blocks to use

#### Hint Level 3 (Complete Reveal)
- Full step-by-step solution with exact blocks and parameters
- "Keyboard event: up key → Left motor: FWD 50% → Right motor: FWD 50%"

### 3. Workspace Analysis & Debugging

Automatically detects common issues:

#### Common Issues Detected

1. **Missing Keyboard Events**
   - Action blocks without event triggers
   - "You have motor blocks but no keyboard event to start them"

2. **Zero Speed Motors**
   - Motor speed set to 0%
   - "Motor won't move at 0% speed - increase to 50%+"

3. **Opposing Motors**
   - Left/right motors in opposite directions
   - "Motors are opposed - robot will spin in place"

4. **Invalid Servo Angles**
   - Angles outside 0-180° range
   - "Servo angle {N} is outside valid range (0-180)"

5. **Invalid Pin Numbers**
   - Pins not in valid GPIO list
   - "Pin {N} is not valid - use: 2,4,5,12,13..."

6. **Disconnected Keyboard Events**
   - Keyboard events with no connected action blocks
   - "Keyboard event has no actions - connect motor/servo blocks"

### 4. Message Formatting

AI messages are formatted with custom styling:

```css
**Header** → Large, bold with underline
**Subheader** → Medium, bold with left border
- Bullet → Custom bullet with spacing
1. Numbered → Custom number styling
`code` → Inline code with background
```**Bold** → Strong emphasis
*Italic* → Italic text
[Link] → Styled hyperlinks
```

### 5. Off-Topic Redirection

When users ask non-robot questions, the chatbot responds:

```
🤖 I'm your Magicbit robot programming assistant!

I can help you with:
🔧 Robot Programming
🔍 Debug
💡 Hints
📚 Explain

Instead of "[user's question]", try asking:
• "Make my robot move forward when I press the up arrow"
• "Add a servo that turns 90 degrees on pin 15"
• "Debug my blocks"

What would you like your robot to do? 🚀
```

### 6. Block Workspace Manipulation

The chatbot can directly manipulate the Blockly workspace:

#### Functions Available:

**addBlockToWorkspace(type, fields, offset, connectToPrevious)**
- Creates new block of specified type
- Sets field values
- Positions block in workspace
- Optionally connects to previous block

**replaceWorkspaceWithXML(xmlString)**
- Clears current workspace
- Parses XML string
- Loads blocks from XML
- Renders updated workspace

**getCurrentWorkspaceXML()**
- Exports current workspace to XML DOM
- Used for sending context to Gemini

**analyzeWorkspace()**
- Gets all blocks in workspace
- Checks for common issues
- Returns diagnostics array

---

## Technical Architecture

### Component Structure

```
AIChatbot
├── Props
│   ├── position (left/right)
│   ├── workspaceRef (Blockly workspace reference)
│   ├── onClose (callback)
│   ├── username (user display name)
│   ├── userAge (for complexity adaptation)
│   └── visible (show/hide chatbot)
│
├── State
│   ├── input (current input text)
│   ├── messages (chat history)
│   ├── loading (API call in progress)
│   ├── isExpanded (collapsed/expanded)
│   ├── showHelperBubble (helper tooltip)
│   ├── showFirstTimeTip (one-time tooltip)
│   ├── hintLevel (1, 2, or 3)
│   ├── screenshots (workspace screenshots)
│   └── selectedButton (visual feedback)
│
└── Functions
    ├── handleCommand() - Local pattern matching
    ├── handleSend() - Send message to Gemini
    ├── handleSendDirect() - Send without input display
    ├── handleButtonClick() - Smart chip actions
    ├── formatAIMessage() - Format markdown-style text
    ├── getResponseComplexity() - Determine age-based complexity
    ├── analyzeWorkspace() - Check for issues
    ├── generateDebugResponse() - Create debug analysis
    ├── generateHintResponse() - Progressive hint generation
    ├── generateExplainResponse() - Explain blocks
    ├── generateRedirectResponse() - Off-topic redirect
    ├── isOffTopic() - Check for non-robot queries
    ├── addBlockToWorkspace() - Add Blockly block
    ├── replaceWorkspaceWithXML() - Update workspace from XML
    ├── getCurrentWorkspaceXML() - Export current blocks
    ├── captureScreenshot() - Take workspace screenshot
    └── refreshChat() - Reset to initial state
```

### Data Flow

```
User Input
    ↓
Local Pattern Check (handleCommand)
    ↓
┌─ Match Found → Instant Response
│       ↓
│   Add Blocks to Workspace
│       ↓
│   Show Success Message
│
└─ No Match → Gemini API Call
        ↓
    Build Payload (system prompt + context + user request)
        ↓
    POST to Gemini API
        ↓
    ┌─ "OFF_TOPIC_REDIRECT" → Show Redirect Message
    │
    ├─ XML Response → Parse & Update Workspace
    │
    └─ Text Response → Format & Display
```

### Complexity Adaptation Flow

```
User Age Check
    ↓
Try userAge prop → userData.age → registrationData.age → localStorage
    ↓
Determine Complexity
    ↓
┌─ Age < 12 → "simple" (friendly, encouraging)
│
├─ Age 12-15 → "intermediate" (balanced, some technical terms)
│
└─ Age 15+ → "advanced" (concise, technical)
    ↓
Include in Gemini Prompt
    ↓
AI Adapts Response Style
```

### Error Handling

```javascript
try {
  // API call
  const response = await fetch(url, { method: "POST", ... });
  
  if (!response.ok) {
    throw new Error(`Gemini error: ${response.status}`);
  }
  
  // Parse and process
  const data = await response.json();
  const aiAnswer = data.candidates?.[0]?.content?.parts?.[0]?.text;
  
  // Extract XML and update workspace
  
} catch (err) {
  console.error("AI API Error:", err);
  setMessages([...messages, { 
    role: "ai", 
    text: "⚠️ Sorry, an AI error occurred. Please try again later." 
  }]);
}
```

---

## Security Considerations

⚠️ **API Key Exposure**: The Gemini API key is hardcoded in the source code. This should be moved to:
- Environment variable (`.env.local`)
- Server-side proxy endpoint
- Secure configuration service

**Recommended Fix:**
```javascript
// Instead of:
const apiKey = "AIzaSyD2o7sXV8577lISSvLVG4YbQkXdNM5zh-Q";

// Use:
const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
```

---

## Usage Examples

### Example 1: Creating Robot Movement

**User:** "Make my robot move forward when I press the up arrow"

**Process:**
1. Gemini analyzes request
2. Creates keyboard event block for "up" key
3. Creates two motor blocks (LEFT and RIGHT) both set to FWD at 50%
4. Connects blocks in sequence
5. Responds: "✅ Workspace updated with new blocks!"

### Example 2: Debugging

**User:** "Why doesn't my LED blink?"

**Process:**
1. Analyzes workspace XML
2. Detects missing keyboard event
3. Responds (age-appropriate):
   - Simple: "Your blocks need a keyboard event to start them!"
   - Advanced: "Root cause: Missing event trigger mechanism. Add keyboard_when_custom_key_pressed."

### Example 3: Progressive Hints

**User:** (clicks "Hint" 3 times)

**Hint 1:** "You need a keyboard event block to detect key presses"  
**Hint 2:** "Add motor blocks! Set LEFT and RIGHT to FWD at 50%"  
**Hint 3:** "Complete solution: keyboard_when_key_pressed(up) → magicbit_motor(LEFT, FWD, 50) → magicbit_motor(RIGHT, FWD, 50)"

### Example 4: Off-Topic Redirect

**User:** "What's the weather today?"

**Response:**
```
🤖 I'm your Magicbit robot programming assistant!

I can help you with robot programming, not weather.

Instead of "What's the weather today?", try asking:
• "Make my robot move forward when I press up"
• "Debug my blocks"

What would you like your robot to do? 🚀
```

---

## Performance Optimizations

1. **Local Pattern Matching**: Common commands execute instantly without API calls
2. **Lazy Loading**: Chatbot only renders when visible
3. **Debouncing**: Input validation before API calls
4. **Smart Chips**: Pre-defined commands reduce typing and API usage
5. **Caching**: Messages stored in state, not re-fetched

---

## Future Improvements

### Suggested Enhancements

1. **API Key Security**: Move to environment variable or server proxy
2. **Rate Limiting**: Prevent API abuse with request throttling
3. **Conversation History**: Save chat history to localStorage
4. **Voice Input**: Add speech-to-text for accessibility
5. **Multi-Language**: Support multiple languages
6. **Screenshot Analysis**: Send workspace screenshots to Gemini for visual debugging
7. **Block Templates**: Pre-built templates for common robot tasks
8. **User Feedback**: Allow rating of AI responses
9. **Analytics**: Track most common queries and success rates
10. **Offline Mode**: Basic functionality without API calls

---

## Conclusion

The MagicbitNeo AI Chatbot is a sophisticated educational assistant that combines:
- **Local intelligence** (pattern matching for instant responses)
- **Cloud AI** (Gemini 2.0 for complex understanding)
- **Age adaptation** (responses tailored to user age)
- **Workspace integration** (direct block manipulation)
- **Progressive learning** (escalating hints system)

It serves as both a **coding assistant** and a **learning companion**, helping users of all ages create robot programs through natural language interaction.

---

**Document Version:** 1.0  
**Last Updated:** September 30, 2025  
**Implementation:** `components/AI/chatbot.jsx` (2,433 lines)

