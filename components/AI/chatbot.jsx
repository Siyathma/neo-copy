import React, { useState, useRef, useEffect } from 'react';
import { FaChevronRight, FaRegPaperPlane } from "react-icons/fa";
import * as Blockly from "blockly";
import chatbotImg from '@/assets/chatbot.png';
import ChatBubbleSVG from "@/assets/chat-bubble.svg";
import Image from 'next/image';
import { useUser } from '@/context/UserContext';
import html2canvas from 'html2canvas';

export default function AIChatbot({ position = "right", workspaceRef, onClose, username = "there", userAge = null, visible = true }) {
  // Import useUser to access registrationData and userData
  const { registrationData, userData } = useUser();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: "ai",
      text: `Hi ${username}! I'm your AI assistant. How can I help you with Magicbit blocks today?`,
    },
  ]);
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);
  const [isExpanded, setIsExpanded] = useState(false); // Start collapsed (image only)
  const [showFirstTimeTip, setShowFirstTimeTip] = useState(false);
  // Show helper bubble by default while collapsed; hide after expansion
  const [showHelperBubble, setShowHelperBubble] = useState(true);
  // Hint system state
  const [hintLevel, setHintLevel] = useState(1); // 1, 2, or 3 (reveal)
  // Screenshot state
  const [screenshots, setScreenshots] = useState([]);
  // Button selection state
  const [selectedButton, setSelectedButton] = useState(null);
  
  // Function to refresh chat - reset to initial state
  const refreshChat = () => {
    setMessages([
      {
        role: "ai",
        text: `Hi ${username}! I'm your AI assistant. How can I help you with Magicbit blocks today?`,
      },
    ]);
    setScreenshots([]);
    setSelectedButton(null);
    setHintLevel(1);
    setInput('');
    setLoading(false);
  };

  // Function to handle button clicks with visual feedback
  const handleButtonClick = async (buttonType, message, captureScreenshotForHelp = false) => {
    // Set visual selection state (keep blue until reply)
    setSelectedButton(buttonType);
    
    // Expand chat if collapsed
    if (!isExpanded) {
      setIsExpanded(true);
      setShowHelperBubble(false);
      setShowFirstTimeTip(true);
    }
    
    // Don't set input text - keep input area empty like Gemini
    // Send message immediately without showing text in input
    await handleSendDirect(message, captureScreenshotForHelp);
  };

  // Function to send message directly without showing in input
  const handleSendDirect = async (message, captureScreenshotForHelp = false) => {
    // Capture screenshot if this is a help/debug request
    let screenshot = null;
    if (captureScreenshotForHelp || message.toLowerCase().includes('help') || message.toLowerCase().includes('debug')) {
      console.log('📸 Capturing screenshot for help/debug request...');
      screenshot = await captureScreenshot();
      if (screenshot) {
        setScreenshots((prev) => [...prev, screenshot]);
      }
    }

    const userMessage = { 
      role: "user", 
      text: message,
      screenshot: screenshot ? screenshot.id : null
    };
    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    const localResponse = handleCommand(message);
    console.log(`🔍 Local response: ${localResponse ? 'FOUND' : 'NULL'}`);
    if (localResponse) {
      console.log(`✅ Using local response: ${localResponse.substring(0, 50)}...`);
      setMessages((prev) => [...prev, { role: "ai", text: localResponse }]);
      // Clear selection and loading immediately after local response
      setSelectedButton(null);
      setLoading(false);
      return;
    }

    console.log(`⚠️ No local pattern matched, falling back to Gemini AI`);
    // Continue with Gemini API call...
    try {
      const apiKey = "AIzaSyD2o7sXV8577lISSvLVG4YbQkXdNM5zh-Q";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

      // Get current workspace XML
      const currentXML = getCurrentWorkspaceXML();
      const currentXMLString = currentXML ? Blockly.Xml.domToText(currentXML) : "No existing blocks";
      
      // Get user complexity level for age-appropriate responses
      const complexity = getResponseComplexity();

      const payload = {
        contents: [{
          role: "user",
          parts: [{
            text: `You are a Blockly assistant for Magicbit robot programming ONLY. 

**CRITICAL: If the user asks about anything OTHER than robot programming (like recipes, weather, news, games, etc.), respond with exactly this message:**
"OFF_TOPIC_REDIRECT"

Current workspace XML: ${currentXMLString}

User message: ${message}

Complexity level: ${complexity}

Respond with helpful robot programming guidance.`
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048,
        }
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = await response.json();
      const aiAnswer = data.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I couldn't generate a response.";
      
      console.log("🤖 AI Answer:", aiAnswer);

      // Check if AI detected off-topic request
      if (aiAnswer.trim() === "OFF_TOPIC_REDIRECT") {
        setMessages((prev) => [...prev, { role: "ai", text: generateRedirectResponse(message) }]);
        // Clear selection and loading immediately after off-topic response
        setSelectedButton(null);
        setLoading(false);
        return;
      }

      // Process XML blocks if found
      const xmlMatch = aiAnswer.match(/<xml[^>]*>[\s\S]*?<\/xml>/i);
      if (xmlMatch) {
        const xmlString = xmlMatch[0];
        console.log("🔍 XML detected in response:", xmlString);
        
        try {
          const xml = Blockly.Xml.textToDom(xmlString);
          const success = updateWorkspaceFromXML(xml);
          
          if (success) {
            setMessages((prev) => [...prev, { role: "ai", text: "✅ Workspace updated with new blocks!" }]);
          } else {
            setMessages((prev) => [...prev, { role: "ai", text: "⚠️ Failed to update workspace." }]);
          }
          // Clear selection and loading immediately after XML response
          setSelectedButton(null);
          setLoading(false);
        } catch (err) {
          console.error("XML Parse Error:", err);
          setMessages((prev) => [...prev, { role: "ai", text: "⚠️ Failed to parse XML blocks." }]);
          // Clear selection and loading immediately after XML error
          setSelectedButton(null);
          setLoading(false);
        }
      } else {
        // Show text response
        setMessages((prev) => [...prev, { role: "ai", text: aiAnswer }]);
        // Clear selection and loading immediately after text response
        setSelectedButton(null);
        setLoading(false);
      }
    } catch (err) {
      console.error("❌ AI API Error:", err);
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: "⚠️ Sorry, an AI error occurred. Please try again later." },
      ]);
      // Clear selection and loading immediately after error
      setSelectedButton(null);
      setLoading(false);
    }
  };

  // Function to capture screenshot of the workspace
  const captureScreenshot = async () => {
    try {
      // Find the main workspace container
      const workspaceElement = document.querySelector('.blockly-workspace');
      if (!workspaceElement) {
        console.warn('Workspace element not found for screenshot');
        return null;
      }

      // Capture screenshot
      const canvas = await html2canvas(workspaceElement, {
        backgroundColor: '#ffffff',
        scale: 0.5, // Reduce size for better performance
        useCORS: true,
        allowTaint: true,
        logging: false
      });

      // Convert to data URL
      const screenshotDataUrl = canvas.toDataURL('image/png');
      
      // Generate unique ID for the screenshot
      const screenshotId = `screenshot_${Date.now()}`;
      
      return {
        id: screenshotId,
        dataUrl: screenshotDataUrl,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error capturing screenshot:', error);
      return null;
    }
  };

  // Function to determine response complexity based on user age
  const getResponseComplexity = () => {
    // Try to get age from multiple sources
    let ageValue = userAge;
    
    console.log("🔍 Chatbot - Age sources check:", {
      userAge: userAge,
      userDataAge: userData?.age,
      registrationDataAge: registrationData?.age,
      localStorageAge: localStorage.getItem("age")
    });
    
    if (!ageValue || ageValue === null || ageValue === undefined) {
      // Try userData from UserContext first (most reliable)
      if (userData?.age) {
        ageValue = userData.age;
        console.log("🔍 Chatbot - Using age from userData:", ageValue);
      }
    }
    
    if (!ageValue || ageValue === null || ageValue === undefined) {
      // Try registrationData from UserContext
      if (registrationData?.age) {
        ageValue = registrationData.age;
        console.log("🔍 Chatbot - Using age from registrationData:", ageValue);
      }
    }
    
    if (!ageValue || ageValue === null || ageValue === undefined) {
      // Fallback to localStorage
      try {
        const storedAge = localStorage.getItem("age");
        if (storedAge && storedAge.trim()) {
          ageValue = parseInt(storedAge.trim());
          console.log("🔍 Chatbot - Using age from localStorage:", ageValue);
        }
      } catch (error) {
        console.error("❌ Error reading age from localStorage:", error);
      }
    }
    
    if (!ageValue || ageValue === null || ageValue === undefined || isNaN(ageValue)) {
      console.log("🔍 Chatbot - No age data available, using standard responses");
      return 'standard'; // Default to standard if no age
    }
    
    const age = parseInt(ageValue);
    console.log("🔍 Chatbot - Using age:", age, "for complexity determination");
    
    if (age < 12) {
      console.log("🔍 Chatbot - Age under 12, using simple responses");
      return 'simple'; // Simple responses for users under 12
    } else if (age >= 12 && age <= 15) {
      console.log("🔍 Chatbot - Age 12-15, using intermediate responses");
      return 'intermediate'; // Intermediate responses for 12-15 age group
    } else {
      console.log("🔍 Chatbot - Age above 15, using advanced responses");
      return 'advanced'; // Advanced responses for users above 15
    }
  };

  // Function to format AI message text for better readability
  const formatAIMessage = (text) => {
    if (!text) return text;
    
    // Split text into lines and process each line
    const lines = text.split('\n');
    const formattedLines = lines.map((line, index) => {
      const trimmedLine = line.trim();
      
      // Handle headers (lines starting with **)
      if (trimmedLine.startsWith('**') && trimmedLine.endsWith('**')) {
        return (
          <div key={index} className="ai-header">
            {trimmedLine.slice(2, -2)}
          </div>
        );
      }
      
      // Handle bullet points (lines starting with - or •)
      if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('• ')) {
        const bulletContent = trimmedLine.slice(2);
        // Process bold text within bullet points
        const processedContent = bulletContent.split('**').map((part, partIndex) => {
          if (partIndex % 2 === 1) {
            // Odd indices are bold text
            return <strong key={partIndex}>{part}</strong>;
          }
          return part;
        });
        
        return (
          <div key={index} className="ai-bullet">
            {processedContent}
          </div>
        );
      }
      
      // Handle numbered lists (lines starting with numbers)
      if (/^\d+\.\s/.test(trimmedLine)) {
        // Process bold text within numbered lists
        const processedContent = trimmedLine.split('**').map((part, partIndex) => {
          if (partIndex % 2 === 1) {
            // Odd indices are bold text
            return <strong key={partIndex}>{part}</strong>;
          }
          return part;
        });
        
        return (
          <div key={index} className="ai-numbered">
            {processedContent}
          </div>
        );
      }
      
      // Handle code blocks (lines starting with backticks or containing code)
      if (trimmedLine.startsWith('`') && trimmedLine.endsWith('`')) {
        return (
          <div key={index} className="ai-code">
            {trimmedLine.slice(1, -1)}
          </div>
        );
      }
      
      // Handle regular text
      if (trimmedLine) {
        // Process bold text within regular text
        const processedContent = trimmedLine.split('**').map((part, partIndex) => {
          if (partIndex % 2 === 1) {
            // Odd indices are bold text
            return <strong key={partIndex}>{part}</strong>;
          }
          return part;
        });
        
        return (
          <div key={index} className="ai-text">
            {processedContent}
          </div>
        );
      }
      
      // Handle empty lines
      return <div key={index} className="ai-spacer"></div>;
    });
    
    return formattedLines;
  };
  


  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // One-time tooltip for first-time users
  useEffect(() => {
    try {
      const seen = localStorage.getItem('neo_ai_tip_seen');
      if (!seen) {
        setShowFirstTimeTip(true);
        const t = setTimeout(() => setShowFirstTimeTip(false), 6000);
        return () => clearTimeout(t);
      }
    } catch {}
  }, []);

  // Show bubble whenever collapsed; hide when expanded
  useEffect(() => {
    if (isExpanded) {
      setShowHelperBubble(false);
    } else {
      setShowHelperBubble(true);
    }
  }, [isExpanded]);

  // Always show bubble on load (clear any old dismissal flag)
  useEffect(() => {
    try { localStorage.removeItem('neo_ai_helper_dismissed'); } catch {}
    setShowHelperBubble(true);
  }, []);





  // Toggle expand/collapse
  const toggleExpanded = () => {
    setIsExpanded(prev => !prev);
    try { localStorage.setItem('neo_ai_tip_seen', '1'); } catch {}
    setShowFirstTimeTip(false);
  };

  // Get chatbot container classes based on state
  const getChatbotClasses = () => {
    const baseClasses = "chatbot-container-modern";
    return isExpanded ? `${baseClasses} expanded` : `${baseClasses} image-only`;
  };

  const blockList = `
Available Magicbit blocks with parameters:

**Digital Control:**
- magicbit_set_digital(PIN: number, LEVEL: "HIGH"|"LOW") - sets digital pin high/low
- magicbit_clear_display() - clears the OLED display

**Display:**
- magicbit_display_text(TEXT: string, X: number, Y: number) - writes text on OLED at x,y coordinates

**Analog Control:**
- magicbit_set_pwm(PIN: number, VALUE: number 0-255) - sets PWM duty cycle on pin
- magicbit_set_servo(PIN: number, ANGLE: number 0-180) - sets servo angle in degrees
- magicbit_read_analog(PIN: number) - reads analog value from pin

**Sensors:**
- magicbit_touch(PIN: number) - reads touch sensor on pin
- magicbit_read_button(BUTTON: "LEFT"|"RIGHT") - reads left/right button state
- magicbit_ultrasonic(PIN: number) - reads distance from ultrasonic sensor
- magicbit_read_humidity(PIN: number) - reads humidity sensor value

**Output:**
- magicbit_neopixel_rgb(PIN: number, R: number 0-255, G: number 0-255, B: number 0-255) - sets NeoPixel color
- magicbit_play_tone(PIN: number, FREQUENCY: number, DURATION: number) - plays tone on pin

**Motion:**
- magicbit_motor(SIDE: "LEFT"|"RIGHT", DIR: "FWD"|"BWD", SPEED: number 0-100) - controls left/right motor forward/backward with speed percentage

**Control:**
- delay_block(DELAY: number) - adds delay in seconds

**Keyboard Events:**
- keyboard_when_key_pressed(KEY: "up"|"down"|"left"|"right") - handles arrow key press events
- keyboard_when_custom_key_pressed(CUSTOM_KEY: string) - handles custom key press events (e.g., "a", "space", "1")

**Control Blocks (ENCOURAGED):**
- controls_repeat_ext(TIMES: number) - repeat actions N times
- controls_whileUntil(WHILE: condition) - repeat while condition is true
- controls_if(IF: condition, THEN: statement, ELSE: statement) - conditional logic
- logic_compare(OP: "="|"≠"|"<"|"≤"|">"|"≥", A: value, B: value) - comparison operations
- procedures_defnoreturn(NAME: string, STATEMENTS: statement) - define functions

**Important:** Use only the block types listed above. Do NOT use "controls_forever" as it may not be available.

**Important Notes:**
- Use Magicbit blocks for robot actions + Standard Blockly control blocks for programming logic
- **Use keyboard blocks for user input events:**
  - Use \`keyboard_when_key_pressed\` for arrow keys (up, down, left, right)
  - Use \`keyboard_when_custom_key_pressed\` for other keys (a, space, 1, etc.)
- **ENCOURAGE use of control blocks** for better programming structure
- Combine control blocks with Magicbit blocks for powerful robot programming

**Parameter Notes:**
- PIN: Use valid GPIO pin numbers (e.g., 2, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33, 34, 35, 36, 39)
- ANGLE: Servo angles typically 0-180 degrees
- PWM: Values 0-255 (0=off, 255=full on)
- RGB: Each color component 0-255 (0=off, 255=full brightness)
- FREQUENCY: Sound frequency in Hz (e.g., 440 for A4 note)
- DURATION: Time in milliseconds
`;

// Get current workspace XML
const getCurrentWorkspaceXML = () => {
  const workspace = (workspaceRef && workspaceRef.current) ? workspaceRef.current : Blockly.getMainWorkspace();
  if (!workspace) {
    console.error("No Blockly workspace found");
    return null;
  }
  try {
    return Blockly.Xml.workspaceToDom(workspace);
  } catch (err) {
    console.error("Error getting workspace XML:", err);
    return null;
  }
};

// Replace entire workspace with new XML
const replaceWorkspaceWithXML = (xmlString) => {
  console.log("🔧 replaceWorkspaceWithXML called");
  console.log("🔧 XML String length:", xmlString.length);
  console.log("🔧 XML String preview:", xmlString.substring(0, 100));
  
  const workspace = (workspaceRef && workspaceRef.current) ? workspaceRef.current : Blockly.getMainWorkspace();
  console.log("🔧 Workspace found:", !!workspace);
  console.log("🔧 Workspace type:", workspace?.constructor?.name);
  console.log("🔧 workspaceRef:", workspaceRef);
  console.log("🔧 workspaceRef.current:", workspaceRef?.current);
  console.log("🔧 Blockly.getMainWorkspace():", Blockly.getMainWorkspace());
  
  if (!workspace) {
    console.error("❌ No Blockly workspace found");
    console.error("❌ workspaceRef:", workspaceRef);
    console.error("❌ workspaceRef.current:", workspaceRef?.current);
    console.error("❌ Blockly.getMainWorkspace():", Blockly.getMainWorkspace());
    return false;
  }
  
  try {
    console.log("🔧 Clearing current workspace...");
    // Clear current workspace
    workspace.clear();
    
    console.log("🔧 Parsing XML string...");
    console.log("🔧 XML string to parse:", xmlString);
    
    // Parse and add new XML
    const xmlDom = Blockly.utils.xml.textToDom(xmlString);
    console.log("🔧 XML DOM created:", !!xmlDom);
    console.log("🔧 XML DOM node name:", xmlDom.nodeName);
    console.log("🔧 XML DOM children count:", xmlDom.children.length);
    
    console.log("🔧 Adding XML to workspace...");
    console.log("🔧 Available block types:", Object.keys(Blockly.Blocks || {}));
    console.log("🔧 Workspace block types:", workspace.getBlockTypes ? workspace.getBlockTypes() : 'getBlockTypes not available');
    
    try {
      Blockly.Xml.domToWorkspace(xmlDom, workspace);
      console.log("🔧 XML added to workspace");
    } catch (blockError) {
      console.error("❌ Block creation error:", blockError);
      console.error("❌ Error details:", {
        message: blockError.message,
        stack: blockError.stack
      });
      throw blockError;
    }
    
    console.log("🔧 Rendering workspace...");
    // Render the workspace
    workspace.render();
    console.log("🔧 Workspace rendered");
    
    // Check if blocks were actually added
    const blocks = workspace.getAllBlocks(false);
    console.log("🔧 Blocks in workspace after update:", blocks.length);
    console.log("🔧 Block types:", blocks.map(b => b.type));
    
    if (blocks.length === 0) {
      console.error("❌ No blocks were added to workspace despite successful parsing");
      return false;
    }
    
    return true;
  } catch (err) {
    console.error("❌ Error replacing workspace:", err);
    console.error("❌ Error details:", {
      message: err.message,
      stack: err.stack,
      xmlString: xmlString.substring(0, 200),
      xmlLength: xmlString.length
    });
    
    // Additional debugging for common XML issues
    if (err.message.includes("XML")) {
      console.error("❌ XML parsing error - checking XML validity...");
      try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(xmlString, "text/xml");
        const parseError = doc.querySelector("parsererror");
        if (parseError) {
          console.error("❌ XML Parse Error:", parseError.textContent);
        }
      } catch (xmlErr) {
        console.error("❌ XML validation error:", xmlErr);
      }
    }
    
    return false;
  }
};

const addBlockToWorkspace = (type, fields = {}, offset = [20, 20], connectToPrevious = false) => {
  console.log(`🔧 addBlockToWorkspace called with type: ${type}, fields:`, fields, `connectToPrevious: ${connectToPrevious}`);
  
  // Defensive: use workspaceRef if available, else fallback to Blockly.getMainWorkspace()
  const workspace = (workspaceRef && workspaceRef.current) ? workspaceRef.current : Blockly.getMainWorkspace();
  if (!workspace) {
    console.error("❌ No Blockly workspace found");
    return false;
  }
  
  console.log("✅ Workspace found:", workspace);
  
  try {
    const block = workspace.newBlock(type);
    if (!block) {
      console.error(`❌ Failed to create block of type: ${type}`);
      return false;
    }
    
    console.log("✅ Block created:", block);
    
    Object.entries(fields).forEach(([key, value]) => {
      console.log(`🔧 Setting field ${key} to ${value}`);
      block.setFieldValue(value, key);
    });
    
    block.initSvg();
    block.render();
    
    // Get all existing blocks to calculate next position
    const existingBlocks = workspace.getAllBlocks(false);
    const blockCount = existingBlocks.length;
    
    // Position blocks in a vertical sequence for LED blinking
    const blockWidth = 200; // Approximate block width
    const blockHeight = 60; // Approximate block height
    const spacing = 5; // Reduced spacing for better connections
    
    const x = 100; // Fixed X position for vertical alignment
    const y = 50 + (blockCount * (blockHeight + spacing));
    
    console.log(`🔧 Positioning block ${blockCount + 1} at: (${x}, ${y})`);
    
    // Move block to calculated position
    block.moveTo(new Blockly.utils.Coordinate(x, y));
    
    // If this block should connect to the previous one, find the last block and connect
    if (connectToPrevious && blockCount > 0) {
      const previousBlock = existingBlocks[blockCount - 1];
      console.log(`🔧 Attempting to connect ${block.type} to ${previousBlock.type}`);
      
      // Try to connect this block to the previous one
      if (previousBlock.getNextBlock() === null && block.getPreviousBlock() === null) {
        try {
          // Force the connection
          previousBlock.nextConnection.connect(block.previousConnection);
          console.log("✅ Successfully connected blocks");
        } catch (connectErr) {
          console.log("⚠️ Could not connect blocks:", connectErr.message);
          // Try alternative connection method
          try {
            block.previousConnection.connect(previousBlock.nextConnection);
            console.log("✅ Successfully connected blocks (alternative method)");
          } catch (connectErr2) {
            console.log("⚠️ Alternative connection also failed:", connectErr2.message);
          }
        }
      }
    }
    
    workspace.render();
    
    console.log("✅ Block successfully added to workspace");
    console.log(`🔧 Total blocks in workspace: ${workspace.getAllBlocks(false).length}`);
    return true;
  } catch (err) {
    console.error("❌ Error adding block to workspace:", err);
    console.error("❌ Error details:", {
      message: err.message,
      stack: err.stack,
      type: type,
      fields: fields
    });
    return false;
  }
};

// Workspace Analysis Functions
const analyzeWorkspace = () => {
  const workspace = (workspaceRef && workspaceRef.current) ? workspaceRef.current : Blockly.getMainWorkspace();
  if (!workspace) {
    return { blocks: [], issues: [], diagnostics: [] };
  }

  const blocks = workspace.getAllBlocks(false);
  const issues = [];
  const diagnostics = [];

  // Check for keyboard events without connected action blocks
  blocks.forEach(block => {
    const blockType = block.type;
    
    if (blockType === 'keyboard_when_key_pressed' || blockType === 'keyboard_when_custom_key_pressed') {
      // Check if keyboard event has connected blocks
      // For keyboard events, check both nested blocks (DO statement) and sequential connections
      const hasNestedBlocks = block.getChildren().length > 0;
      const hasSequentialBlocks = block.nextConnection?.targetBlock();
      
      // Also check if there are any action blocks in the workspace that could be connected
      const hasActionBlocks = blocks.some(b => 
        b.type.includes('magicbit_') && 
        b.type !== 'keyboard_when_key_pressed' && 
        b.type !== 'keyboard_when_custom_key_pressed'
      );
      
      // Debug logging
      console.log(`🔍 Debug Analysis - Keyboard Block: ${blockType}`);
      console.log(`  - hasNestedBlocks: ${hasNestedBlocks}`);
      console.log(`  - hasSequentialBlocks: ${hasSequentialBlocks}`);
      console.log(`  - hasActionBlocks: ${hasActionBlocks}`);
      console.log(`  - block.nextConnection:`, block.nextConnection);
      console.log(`  - block.getChildren():`, block.getChildren());
      
      if (!hasNestedBlocks && !hasSequentialBlocks && hasActionBlocks) {
        issues.push({
          type: 'keyboard_no_actions',
          block: blockType,
          message: 'Keyboard event has no connected action blocks',
          fix: 'Connect motor, servo, or other action blocks to the keyboard event'
        });
        diagnostics.push('keyboard_disconnected');
      }
    }
  });

  // Check for action blocks without keyboard events
  const hasKeyboardEvents = blocks.some(block => 
    block.type === 'keyboard_when_key_pressed' || 
    block.type === 'keyboard_when_custom_key_pressed'
  );
  
  const hasActionBlocks = blocks.some(block => 
    block.type.includes('magicbit_') && 
    block.type !== 'keyboard_when_key_pressed' && 
    block.type !== 'keyboard_when_custom_key_pressed'
  );
  
  // Debug logging for action blocks check
  console.log(`🔍 Debug Analysis - Action Blocks Check:`);
  console.log(`  - hasKeyboardEvents: ${hasKeyboardEvents}`);
  console.log(`  - hasActionBlocks: ${hasActionBlocks}`);
  
  if (hasActionBlocks && !hasKeyboardEvents) {
    issues.push({
      type: 'actions_no_keyboard',
      block: 'action_blocks',
      message: 'Action blocks found but no keyboard control events',
      fix: 'Add keyboard event blocks (arrow keys or custom keys) to control your robot'
    });
    diagnostics.push('actions_no_control');
  }

  // Analyze each block for common issues
  blocks.forEach(block => {
    const blockType = block.type;
    
    // Check for motor blocks with zero speed
    if (blockType === 'magicbit_motor') {
      const speedField = block.getField('SPEED');
      if (speedField && speedField.getValue() === '0') {
        issues.push({
          type: 'zero_speed',
          block: blockType,
          message: 'Motor speed is set to 0% - robot won\'t move',
          fix: 'Increase speed to 50% or higher'
        });
        diagnostics.push('speed_zero');
      }
    }

    // Check for conflicting motor directions
    if (blockType === 'magicbit_motor') {
      const side = block.getField('SIDE')?.getValue();
      const dir = block.getField('DIR')?.getValue();
      const speed = block.getField('SPEED')?.getValue();
      
      // Look for opposing motors that would cause spinning
      const otherMotors = blocks.filter(b => 
        b.type === 'magicbit_motor' && 
        b !== block && 
        b.getField('SIDE')?.getValue() !== side &&
        b.getField('SPEED')?.getValue() !== '0'
      );
      
      if (otherMotors.length > 0) {
        const otherDir = otherMotors[0].getField('DIR')?.getValue();
        if (dir !== otherDir) {
          issues.push({
            type: 'motors_opposed',
            block: blockType,
            message: 'Motors are set to opposite directions - robot will spin in place',
            fix: 'Set both motors to same direction (FWD or BWD)'
          });
          diagnostics.push('motors_opposed');
        }
      }
    }

    // Keyboard event connection check is handled above in the first loop

    // Check for servo angle out of range
    if (blockType === 'magicbit_set_servo') {
      const angleField = block.getField('ANGLE');
      if (angleField) {
        const angle = parseInt(angleField.getValue());
        if (angle < 0 || angle > 180) {
          issues.push({
            type: 'servo_angle_invalid',
            block: blockType,
            message: `Servo angle ${angle} is outside valid range (0-180 degrees)`,
            fix: 'Set servo angle between 0 and 180 degrees'
          });
          diagnostics.push('servo_angle_invalid');
        }
      }
    }

    // Check for invalid pin numbers
    if (blockType.includes('magicbit_') && blockType !== 'magicbit_clear_display') {
      const pinField = block.getField('PIN');
      if (pinField) {
        const pin = parseInt(pinField.getValue());
        const validPins = [2, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33, 34, 35, 36, 39];
        if (!validPins.includes(pin)) {
          issues.push({
            type: 'invalid_pin',
            block: blockType,
            message: `Pin ${pin} is not a valid GPIO pin`,
            fix: `Use a valid GPIO pin: ${validPins.join(', ')}`
          });
          diagnostics.push('invalid_pin');
        }
      }
    }
  });

  return { blocks, issues, diagnostics };
};

// Generate debug response based on workspace analysis
const generateDebugResponse = (userInput = "") => {
  const analysis = analyzeWorkspace();
  const complexity = getResponseComplexity();
  
  if (analysis.blocks.length === 0) {
    if (complexity === 'simple') {
      return "🔍 **Debug Check**\n\nNo blocks found! Add some blocks first.";
    } else if (complexity === 'intermediate') {
      return "🔍 **Debug Analysis**\n\n**Workspace Status**: Empty\n**Recommendation**: Start by adding blocks to your workspace.\n\n**Quick Start**:\n• Add a keyboard event block (like 'when space key pressed')\n• Add action blocks (LED, motor, servo)\n• Connect them together\n\n**Try saying**: \"add keyboard event for space key\"";
    } else if (complexity === 'advanced') {
      return "🔍 **Advanced Debug Analysis**\n\n**Workspace Status**: Empty\n**Recommendation**: Initialize your workspace with blocks before debugging.\n\n**Next Steps**:\n• Add input blocks (keyboard events)\n• Add action blocks (motors, LEDs, servos)\n• Connect blocks in logical sequence";
    } else {
      return "🔍 **Debug Analysis**\n\n**Workspace Status**: Empty\n**Recommendation**: Start by adding blocks to your workspace.\n\n**Quick Start**:\n• Add a keyboard event block (like 'when space key pressed')\n• Add action blocks (LED, motor, servo)\n• Connect them together\n\n**Try saying**: \"add keyboard event for space key\"";
    }
  }

  // Check for blocks that need keyboard events but don't have them
  const hasKeyboardEvent = analysis.blocks.some(b => 
    b.type === 'keyboard_when_key_pressed' || b.type === 'keyboard_when_custom_key_pressed'
  );
  
  const hasActionBlocks = analysis.blocks.some(b => 
    b.type.includes('magicbit_') && b.type !== 'keyboard_when_key_pressed' && b.type !== 'keyboard_when_custom_key_pressed'
  );

  // If user is complaining about something not working and there are action blocks without keyboard events
  const userComplaining = userInput.toLowerCase().includes('not working') || 
                          userInput.toLowerCase().includes('not blinking') ||
                          userInput.toLowerCase().includes('why') ||
                          userInput.toLowerCase().includes('problem');

  if (hasActionBlocks && !hasKeyboardEvent && userComplaining) {
    if (complexity === 'simple') {
      return `🔍 **Found the Problem!**

Your blocks need a keyboard event to start them.

**Fix**: Add a keyboard event block
• Use arrow keys (up, down, left, right)
• Use other keys (space, a, 1, etc.)

**Quick Fix**: Say "add keyboard event for space key"`;
    } else if (complexity === 'intermediate') {
      return `🔍 **Debug Analysis**

**Issue Identified**: Missing event trigger mechanism

**Problem**: You have action blocks (LED, motor, servo) but no keyboard event to start them.

**Technical Analysis**:
• Action blocks detected: ${analysis.blocks.filter(b => b.type.includes('magicbit_') && b.type !== 'keyboard_when_key_pressed' && b.type !== 'keyboard_when_custom_key_pressed').length}
• Event triggers: 0
• Execution path: Blocked

**Solution**: Add a keyboard event block:
• Use \`keyboard_when_key_pressed\` for arrow keys (up, down, left, right)
• Use \`keyboard_when_custom_key_pressed\` for other keys (space, a, 1, etc.)

**Quick Fix**: Try saying "add keyboard event for space key" or "add keyboard event for up arrow"

💡 **Technical Note**: Action blocks require event-driven programming - keyboard events provide the trigger mechanism for execution.`;
    } else if (complexity === 'advanced') {
      return `🔍 **Advanced Debug Analysis**

**Root Cause Identified**: Missing event trigger mechanism

**Technical Analysis**:
• Action blocks detected: ${analysis.blocks.filter(b => b.type.includes('magicbit_') && b.type !== 'keyboard_when_key_pressed' && b.type !== 'keyboard_when_custom_key_pressed').length}
• Event triggers: 0
• Execution path: Blocked

**Solution Architecture**:
• Implement \`keyboard_when_key_pressed\` for directional inputs
• Implement \`keyboard_when_custom_key_pressed\` for functional inputs
• Establish event-action binding

**Implementation**: "add keyboard event for [key]"`;
    }
    return `🔍 **Debug Analysis**

**Issue Identified**: Missing event trigger mechanism

**Problem**: You have action blocks (LED, motor, servo) but no keyboard event to start them.

**Technical Analysis**:
• Action blocks detected: ${analysis.blocks.filter(b => b.type.includes('magicbit_') && b.type !== 'keyboard_when_key_pressed' && b.type !== 'keyboard_when_custom_key_pressed').length}
• Event triggers: 0
• Execution path: Blocked

**Solution**: Add a keyboard event block:
• Use \`keyboard_when_key_pressed\` for arrow keys (up, down, left, right)
• Use \`keyboard_when_custom_key_pressed\` for other keys (space, a, 1, etc.)

**Quick Fix**: Try saying "add keyboard event for space key" or "add keyboard event for up arrow"

💡 **Technical Note**: Action blocks require event-driven programming - keyboard events provide the trigger mechanism for execution.`;
  }

  if (analysis.issues.length === 0) {
    if (complexity === 'simple') {
      return "✅ **All Good!**\n\nNo problems found. Your blocks look perfect!";
    } else if (complexity === 'intermediate') {
      return "✅ **Debug Analysis Complete**\n\n**Status**: All systems operational\n**Code Quality**: Passed validation\n**Execution Path**: Clear\n\n**Recommendation**: Your blocks are properly configured. You can:\n• Test your program by pressing the assigned keys\n• Ask for hints if you want to optimize\n• Add more functionality if needed\n\n**Next Steps**: Try running your program or say \"give me a hint\" for optimization tips.";
    } else if (complexity === 'advanced') {
      return "✅ **Advanced Debug Analysis Complete**\n\n**Status**: All systems operational\n**Code Quality**: Passed validation\n**Execution Path**: Clear\n\n**Recommendation**: Proceed with testing or request hints for optimization.";
    }
    return "✅ **Debug Analysis Complete**\n\n**Status**: All systems operational\n**Code Quality**: Passed validation\n**Execution Path**: Clear\n\n**Recommendation**: Your blocks are properly configured. You can:\n• Test your program by pressing the assigned keys\n• Ask for hints if you want to optimize\n• Add more functionality if needed\n\n**Next Steps**: Try running your program or say \"give me a hint\" for optimization tips.";
  }

  if (complexity === 'simple') {
    let response = "🔍 **Found Issues**\n\n";
    analysis.issues.forEach((issue, index) => {
      response += `${index + 1}. ${issue.message}\n`;
      response += `Fix: ${issue.fix}\n\n`;
    });
    return response;
  } else if (complexity === 'intermediate') {
    let response = "🔍 **Debug Analysis**\n\n**Issues Detected**: Found problems that may prevent program execution:\n\n";
    analysis.issues.forEach((issue, index) => {
      response += `**${index + 1}. ${issue.message}**\n`;
      response += `**Resolution**: ${issue.fix}\n`;
      response += `**Priority**: High\n\n`;
    });
    response += "**Technical Recommendations**:\n";
    response += "• Validate motor speed parameters (>0%)\n";
    response += "• Verify event-action block connections\n";
    response += "• Check GPIO pin assignments\n";
    response += "• Ensure servo angle constraints (0-180°)\n";
    response += "• Test individual components before integration\n\n";
    response += "**Next Steps**: Fix the issues above, then test your program or ask for hints.";
    return response;
  } else if (complexity === 'advanced') {
    let response = "🔍 **Advanced Debug Analysis**\n\n**Issues Detected**:\n\n";
    analysis.issues.forEach((issue, index) => {
      response += `**${index + 1}. ${issue.message}**\n`;
      response += `**Resolution**: ${issue.fix}\n`;
      response += `**Impact**: High priority\n\n`;
    });
    response += "**Technical Recommendations**:\n";
    response += "• Validate motor speed parameters (>0%)\n";
    response += "• Verify event-action block connections\n";
    response += "• Check GPIO pin assignments\n";
    response += "• Ensure servo angle constraints (0-180°)";
    return response;
  }

  let response = "🔍 **Debug Analysis**\n\n**Issues Detected**: Found problems that may prevent program execution:\n\n";
  
  analysis.issues.forEach((issue, index) => {
    response += `**${index + 1}. ${issue.message}**\n`;
    response += `**Resolution**: ${issue.fix}\n`;
    response += `**Priority**: High\n\n`;
  });

  response += "**Technical Recommendations**:\n";
  response += "• Validate motor speed parameters (>0%)\n";
  response += "• Verify event-action block connections\n";
  response += "• Check GPIO pin assignments\n";
  response += "• Ensure servo angle constraints (0-180°)\n";
  response += "• Test individual components before integration\n\n";
  response += "**Next Steps**: Fix the issues above, then test your program or ask for hints.";

  return response;
};

// Generate hint response based on current workspace and hint level
const generateHintResponse = () => {
  const analysis = analyzeWorkspace();
  const blocks = analysis.blocks;
  const complexity = getResponseComplexity();
  
  if (blocks.length === 0) {
    if (complexity === 'simple') {
      return "💡 **Hint**\n\nAdd a keyboard event block first!";
    } else if (complexity === 'advanced') {
      return "💡 **Advanced Hint**\n\n**Workspace Analysis**: Empty\n**Recommended Action**: Initialize with input detection\n\n**Implementation Strategy**:\n• Deploy `keyboard_when_key_pressed` for directional inputs\n• Deploy `keyboard_when_custom_key_pressed` for functional inputs\n\n**Next Phase**: Add action blocks after input detection is established";
    }
    return "💡 **Hint 1**\n\nStart by adding a keyboard event block to detect when a key is pressed. Try using 'keyboard_when_key_pressed' for arrow keys or 'keyboard_when_custom_key_pressed' for other keys.";
  }

  // Check what blocks exist and provide contextual hints
  const hasKeyboardEvent = blocks.some(b => 
    b.type === 'keyboard_when_key_pressed' || b.type === 'keyboard_when_custom_key_pressed'
  );
  const hasMotor = blocks.some(b => b.type === 'magicbit_motor');
  const hasServo = blocks.some(b => b.type === 'magicbit_set_servo');
  const hasDisplay = blocks.some(b => b.type === 'magicbit_display_text');

  if (hintLevel === 1) {
    if (!hasKeyboardEvent) {
      if (complexity === 'simple') {
        return "💡 **Hint**\n\nAdd a keyboard event block!\n• Use arrow keys (up, down, left, right)\n• Use other keys (space, a, 1, etc.)";
      } else if (complexity === 'advanced') {
        return "💡 **Advanced Hint**\n\n**Missing Component**: Event trigger mechanism\n\n**Implementation Options**:\n• `keyboard_when_key_pressed` - Directional input handling\n• `keyboard_when_custom_key_pressed` - Functional input handling\n\n**Architecture**: Event-driven programming pattern";
      }
      return "💡 **Hint 1**\n\nYou need a keyboard event block to detect key presses.\n\n**Try adding:**\n• `keyboard_when_key_pressed` for arrow keys (up, down, left, right)\n• `keyboard_when_custom_key_pressed` for other keys";
    }
    if (!hasMotor && !hasServo && !hasDisplay) {
      if (complexity === 'simple') {
        return "💡 **Hint**\n\nNow add an action block!\n• Motor block to move robot\n• Servo block to control movement\n• Display block to show text";
      } else if (complexity === 'advanced') {
        return "💡 **Advanced Hint**\n\n**Next Phase**: Action block implementation\n\n**Available Actions**:\n• Motor control (`magicbit_motor`) - Locomotion\n• Servo control (`magicbit_set_servo`) - Precision movement\n• Display output (`magicbit_display_text`) - User feedback\n\n**Recommendation**: Select based on desired robot behavior";
      }
      return "💡 **Hint 1**\n\nNow add an action block!\n\n**Try adding:**\n• Motor block to make the robot move\n• Servo block to control movement\n• Display block to show text";
    }
    if (complexity === 'simple') {
      return "💡 **Hint**\n\nConnect your blocks!\n• Drag action block to keyboard event\n• Make sure they connect";
    } else if (complexity === 'advanced') {
      return "💡 **Advanced Hint**\n\n**Integration Required**: Event-action binding\n\n**Connection Protocol**:\n• Establish data flow from event to action\n• Ensure proper block nesting\n• Validate execution sequence\n\n**Implementation**: Drag action block into event block's execution path";
    }
    return "💡 **Hint 1**\n\nConnect your keyboard event block to an action block.\n\n**How to connect:**\n• Drag the action block (motor, servo, etc.)\n• Connect it to the keyboard event";
  }

  if (hintLevel === 2) {
    if (hasKeyboardEvent && !hasMotor && !hasServo && !hasDisplay) {
      if (complexity === 'simple') {
        return "💡 **Hint**\n\nAdd a motor block!\n• Set LEFT and RIGHT motors to FWD\n• Use speed 50% or higher";
      } else if (complexity === 'advanced') {
        return "💡 **Advanced Hint**\n\n**Motor Configuration Required**\n\n**Dual Motor Setup**:\n• LEFT motor: FWD direction, 50%+ speed\n• RIGHT motor: FWD direction, 50%+ speed\n• Synchronized operation for linear movement\n\n**Block Type**: `magicbit_motor`\n**Parameters**: SIDE, DIR, SPEED";
      }
      return "💡 **Hint 2**\n\nAdd a motor block!\n\n**To move forward:**\n• Set both LEFT and RIGHT motors to FWD direction\n• Use speed 50% or higher\n• Use `magicbit_motor` block";
    }
    if (hasMotor) {
      const motorBlock = blocks.find(b => b.type === 'magicbit_motor');
      if (motorBlock) {
        const speed = motorBlock.getField('SPEED')?.getValue();
        if (speed === '0') {
          if (complexity === 'simple') {
            return "💡 **Hint**\n\nMotor speed is 0%!\n• Change to 50% or higher\n• Robot won't move at 0%";
          } else if (complexity === 'advanced') {
            return "💡 **Advanced Hint**\n\n**Critical Issue**: Zero velocity parameter\n\n**Problem**: Motor speed = 0%\n**Impact**: No mechanical output\n**Resolution**: Increase speed parameter to 50%+\n\n**Technical Note**: PWM signal requires non-zero duty cycle for motor activation";
          }
          return "💡 **Hint 2**\n\nYour motor speed is set to 0%!\n\n**Fix:**\n• Change speed to 50% or higher\n• Robot won't move at 0% speed";
        }
        const side = motorBlock.getField('SIDE')?.getValue();
        const dir = motorBlock.getField('DIR')?.getValue();
        if (complexity === 'simple') {
          return `💡 **Hint**\n\nMotor: ${side} ${dir} at ${speed}%\n\nTo move forward:\n• Need BOTH left and right motors\n• Set both to FWD\n• Use similar speeds (50%+)`;
        } else if (complexity === 'advanced') {
          return `💡 **Advanced Hint**\n\n**Current Configuration**: ${side} motor, ${dir} direction, ${speed}% speed\n\n**Forward Movement Requirements**:\n• Dual motor configuration (LEFT + RIGHT)\n• Synchronized FWD direction\n• Balanced speed parameters (50%+)\n• Symmetrical power distribution\n\n**Next Step**: Add complementary motor block`;
        }
        return `💡 **Hint 2**\n\nYour motor is set to ${side} ${dir} at ${speed}%.\n\n**To move forward:**\n• You need BOTH left and right motors\n• Set both to FWD direction\n• Use similar speeds (50%+)`;
      }
    }
    if (complexity === 'simple') {
      return "💡 **Hint**\n\nCheck connections!\n• Keyboard event connects to action block\n• No gaps between blocks";
    } else if (complexity === 'advanced') {
      return "💡 **Advanced Hint**\n\n**Connection Validation Required**\n\n**Check Points**:\n• Event-action block linkage\n• Execution path continuity\n• Block nesting integrity\n• No execution gaps\n\n**Verification**: Ensure seamless data flow from input to output";
    }
    return "💡 **Hint 2**\n\nMake sure your blocks are connected!\n\n**Check:**\n• Keyboard event should connect to action block\n• Drag motor/servo blocks to connect them\n• No gaps between blocks";
  }

  // Hint Level 3 - Reveal
  if (hintLevel === 3) {
    if (complexity === 'simple') {
      return "🔍 **Full Solution**\n\n**1. Keyboard Event Block**\n• Use arrow key 'up'\n\n**2. Left Motor Block**\n• Set LEFT, FWD, speed 50\n\n**3. Right Motor Block**\n• Set RIGHT, FWD, speed 50\n\n**Connect**: Drag motor blocks to keyboard event\n\n**Tip**: Both motors need same direction!";
    } else if (complexity === 'advanced') {
      return "🔍 **Complete Solution Architecture**\n\n**System Design**: Event-driven robot control\n\n**1. Input Layer**\n• Block: `keyboard_when_key_pressed`\n• Parameter: key='up'\n• Function: Event detection\n\n**2. Control Layer**\n• Block: `magicbit_motor` (LEFT)\n• Parameters: SIDE='LEFT', DIR='FWD', SPEED=50\n• Block: `magicbit_motor` (RIGHT)\n• Parameters: SIDE='RIGHT', DIR='FWD', SPEED=50\n\n**3. Integration Protocol**\n• Nest motor blocks within keyboard event\n• Establish execution sequence\n• Synchronize motor parameters\n\n**Technical Specifications**:\n• PWM frequency: Standard\n• Motor synchronization: Required\n• Speed matching: Critical for linear movement";
    }
    let response = "🔍 **Full Solution**\n\nHere's what you need for a basic robot movement program:\n\n";
    response += "**1. Keyboard Event Block**\n";
    response += "• Use `keyboard_when_key_pressed`\n";
    response += "• Set key to 'up'\n\n";
    response += "**2. Left Motor Block**\n";
    response += "• Use `magicbit_motor`\n";
    response += "• Set SIDE='LEFT', DIR='FWD', SPEED=50\n\n";
    response += "**3. Right Motor Block**\n";
    response += "• Use `magicbit_motor`\n";
    response += "• Set SIDE='RIGHT', DIR='FWD', SPEED=50\n\n";
    response += "**How to Connect:**\n";
    response += "• Drag the motor blocks to connect them to the keyboard event\n\n";
    response += "💡 **Pro Tip:**\n";
    response += "• Both motors need the same direction (FWD)\n";
    response += "• Use similar speeds to move straight!";
    return response;
  }

  if (complexity === 'simple') {
    return "💡 **Hint**: Add blocks step by step!";
  } else if (complexity === 'advanced') {
    return "💡 **Advanced Hint**: Implement systematic block integration following event-driven architecture principles.";
  }
  return "💡 **Hint**: Try adding blocks step by step. Start with a keyboard event, then add action blocks!";
};

// Generate explain response for current workspace blocks
const generateExplainResponse = () => {
  const analysis = analyzeWorkspace();
  const blocks = analysis.blocks;
  const complexity = getResponseComplexity();
  
  if (blocks.length === 0) {
    if (complexity === 'simple') {
      return "📚 **Explanation**\n\nNo blocks yet! Add some blocks and I'll explain them.";
    } else if (complexity === 'advanced') {
      return "📚 **Advanced Explanation**\n\n**Workspace Status**: Empty\n**Analysis**: No blocks to analyze\n**Recommendation**: Add blocks to workspace for detailed technical explanation\n\n**Available Block Types**:\n• Input blocks (keyboard events)\n• Action blocks (motors, servos, displays)\n• Control blocks (loops, conditions)";
    }
    return "📚 **Explanation**\n\nNo blocks to explain yet! Add some blocks to your workspace and I'll explain what they do.";
  }

  if (complexity === 'simple') {
    let response = "📚 **Block Explanation**\n\n";
    blocks.forEach((block, index) => {
      const blockType = block.type;
      response += `${index + 1}. ${blockType}\n`;
      
      switch (blockType) {
        case 'keyboard_when_key_pressed':
          const key = block.getField('KEY')?.getValue();
          response += `• Detects ${key} key press\n`;
          break;
        case 'keyboard_when_custom_key_pressed':
          const customKey = block.getField('CUSTOM_KEY')?.getValue();
          response += `• Detects '${customKey}' key press\n`;
          break;
        case 'magicbit_motor':
          const side = block.getField('SIDE')?.getValue();
          const dir = block.getField('DIR')?.getValue();
          const speed = block.getField('SPEED')?.getValue();
          response += `• ${side} motor: ${dir === 'FWD' ? 'Forward' : 'Backward'} at ${speed}%\n`;
          break;
        case 'magicbit_set_servo':
          const pin = block.getField('PIN')?.getValue();
          const angle = block.getField('ANGLE')?.getValue();
          response += `• Servo on pin ${pin}: ${angle} degrees\n`;
          break;
        case 'magicbit_display_text':
          const text = block.getField('TEXT')?.getValue();
          response += `• Shows "${text}" on display\n`;
          break;
        default:
          response += `• ${blockType} block\n`;
      }
    });
    return response;
  } else if (complexity === 'advanced') {
    let response = "📚 **Advanced Block Analysis**\n\n";
  blocks.forEach((block, index) => {
    const blockType = block.type;
      response += `**${index + 1}. ${blockType}**\n`;
    
    switch (blockType) {
      case 'keyboard_when_key_pressed':
        const key = block.getField('KEY')?.getValue();
          response += `**Function**: Event-driven input detection\n`;
          response += `**Parameter**: KEY='${key}'\n`;
          response += `**Behavior**: Triggers execution path on key press\n`;
          response += `**Type**: Asynchronous event handler\n\n`;
          break;
        case 'keyboard_when_custom_key_pressed':
          const customKey = block.getField('CUSTOM_KEY')?.getValue();
          response += `**Function**: Custom key event detection\n`;
          response += `**Parameter**: CUSTOM_KEY='${customKey}'\n`;
          response += `**Behavior**: Executes on specific key press\n`;
          response += `**Type**: User-defined event handler\n\n`;
          break;
        case 'magicbit_motor':
          const side = block.getField('SIDE')?.getValue();
          const dir = block.getField('DIR')?.getValue();
          const speed = block.getField('SPEED')?.getValue();
          response += `**Function**: Motor control via PWM\n`;
          response += `**Parameters**: SIDE='${side}', DIR='${dir}', SPEED=${speed}%\n`;
          response += `**Behavior**: Controls ${side.toLowerCase()} motor ${dir === 'FWD' ? 'forward' : 'backward'} at ${speed}% duty cycle\n`;
          response += `**Type**: Hardware control block\n\n`;
          break;
        case 'magicbit_set_servo':
          const pin = block.getField('PIN')?.getValue();
          const angle = block.getField('ANGLE')?.getValue();
          response += `**Function**: Servo motor positioning\n`;
          response += `**Parameters**: PIN=${pin}, ANGLE=${angle}°\n`;
          response += `**Behavior**: Sets servo on GPIO pin ${pin} to ${angle} degrees\n`;
          response += `**Type**: Precision control block\n\n`;
          break;
        case 'magicbit_display_text':
          const text = block.getField('TEXT')?.getValue();
          const x = block.getField('X')?.getValue();
          const y = block.getField('Y')?.getValue();
          response += `**Function**: OLED display output\n`;
          response += `**Parameters**: TEXT='${text}', X=${x}, Y=${y}\n`;
          response += `**Behavior**: Renders text at pixel coordinates (${x}, ${y})\n`;
          response += `**Type**: Output block\n\n`;
          break;
        default:
          response += `**Function**: ${blockType} implementation\n`;
          response += `**Type**: Custom block\n\n`;
      }
    });
    return response;
  }

  let response = "📚 **Block Explanation**\n\n";
  
  blocks.forEach((block, index) => {
    const blockType = block.type;
    response += `**${index + 1}. ${blockType}**\n`;
    
    switch (blockType) {
      case 'keyboard_when_key_pressed':
        const key = block.getField('KEY')?.getValue();
        response += `• Detects when the ${key} arrow key is pressed\n`;
        response += `• This is an event handler - it waits for the key press\n`;
        break;
        
      case 'keyboard_when_custom_key_pressed':
        const customKey = block.getField('CUSTOM_KEY')?.getValue();
        response += `• Detects when the '${customKey}' key is pressed\n`;
        response += `• This is an event handler - it waits for the key press\n`;
        break;
        
      case 'magicbit_motor':
        const side = block.getField('SIDE')?.getValue();
        const dir = block.getField('DIR')?.getValue();
        const speed = block.getField('SPEED')?.getValue();
        response += `• Controls the ${side.toLowerCase()} motor\n`;
        response += `• Direction: ${dir === 'FWD' ? 'Forward' : 'Backward'}\n`;
        response += `• Speed: ${speed}% (0% = stopped, 100% = full speed)\n`;
        break;
        
      case 'magicbit_set_servo':
        const pin = block.getField('PIN')?.getValue();
        const angle = block.getField('ANGLE')?.getValue();
        response += `• Controls a servo motor on pin ${pin}\n`;
        response += `• Sets servo to ${angle} degrees (0-180 range)\n`;
        break;
        
      case 'magicbit_display_text':
        const text = block.getField('TEXT')?.getValue();
        const x = block.getField('X')?.getValue();
        const y = block.getField('Y')?.getValue();
        response += `• Shows text "${text}" on the OLED display\n`;
        response += `• Position: x=${x}, y=${y} pixels\n`;
        break;
        
      case 'magicbit_set_digital':
        const pin2 = block.getField('PIN')?.getValue();
        const state = block.getField('LEVEL')?.getValue();
        response += `• Sets digital pin ${pin2} to ${state}\n`;
        response += `• HIGH = 3.3V (on), LOW = 0V (off)\n`;
        break;
        
      case 'delay_block':
        const delay = block.getField('DELAY')?.getValue();
        response += `• Pauses the program for ${delay} seconds\n`;
        response += `• Useful for timing between actions\n`;
        break;
        
      default:
        response += `• This block controls ${blockType.replace('magicbit_', '').replace('_', ' ')}\n`;
    }
    response += "\n";
  });

  response += "💡 **How it works**\n\n";
  response += "• Event blocks (like keyboard) trigger action blocks (like motors)\n";
  response += "• When something happens, connected blocks execute\n";
  response += "• Connect them by dragging blocks together!";
  
  return response;
};

// Check if user input is off-topic and redirect to robot programming
const isOffTopic = (text) => {
  const lower = text.toLowerCase().trim();
  
  // Off-topic keywords that should be redirected
  const offTopicKeywords = [
    'recipe', 'cooking', 'food', 'tea', 'coffee', 'meal', 'ingredients',
    'weather', 'temperature', 'rain', 'sunny', 'cloudy',
    'news', 'politics', 'sports', 'football', 'basketball', 'soccer',
    'movie', 'music', 'song', 'artist', 'actor', 'celebrity',
    'travel', 'vacation', 'hotel', 'flight', 'trip',
    'shopping', 'buy', 'purchase', 'price', 'cost',
    'health', 'medicine', 'doctor', 'hospital', 'sick',
    'relationship', 'dating', 'marriage', 'family',
    'homework', 'school', 'exam', 'test', 'grade',
    'game', 'play', 'fun', 'entertainment',
    'joke', 'funny', 'laugh', 'humor',
    'story', 'book', 'novel', 'reading',
    'art', 'drawing', 'painting', 'design',
    'fashion', 'clothes', 'style', 'dress'
  ];
  
  // Check if input contains off-topic keywords
  return offTopicKeywords.some(keyword => lower.includes(keyword));
};

// Generate redirect response for off-topic queries
const generateRedirectResponse = (originalText) => {
  return `🤖 **I'm your Magicbit robot programming assistant!** 

I can help you with:
🔧 **Robot Programming** - Create blocks for movement, sensors, and actions
🔍 **Debug** - Find and fix issues in your robot code  
💡 **Hints** - Get step-by-step guidance for building robots
📚 **Explain** - Learn what your blocks do

**Instead of "${originalText}", try asking:**
• "Make my robot move forward when I press the up arrow"
• "Add a servo that turns 90 degrees on pin 15"
• "Show text 'Hello Robot' on the display"
• "Debug my blocks" or "Give me a hint"

What would you like your robot to do? 🚀`;
};

const handleCommand = (text) => {
  const lower = text.toLowerCase().trim();
  console.log(`🔍 handleCommand called with: "${text}" -> "${lower}"`);
  
  // Check for off-topic queries first
  if (isOffTopic(text)) {
    return generateRedirectResponse(text);
  }
  
  // Debug command - delegate to Gemini API for intelligent analysis
  if (lower.includes("debug") || lower.includes("why doesn't it work") || lower.includes("what's wrong")) {
    console.log("🔍 Debug request detected - delegating to Gemini API for intelligent analysis");
    return null; // Let Gemini handle it
  }

  // Handle complaints about things not working - delegate to Gemini API
  if (lower.includes("not working") || lower.includes("not blinking") || lower.includes("why") || lower.includes("problem")) {
    console.log("🔍 Problem/complaint detected - delegating to Gemini API for intelligent analysis");
    return null; // Let Gemini handle it
  }

  // Handle keyboard event requests
  const keyboardEventMatch = lower.match(/add\s+keyboard\s+event\s+(?:for\s+)?(?:the\s+)?(up|down|left|right|space|a|b|c|d|e|f|g|h|i|j|k|l|m|n|o|p|q|r|s|t|u|v|w|x|y|z|\d+)/i);
  if (keyboardEventMatch) {
    const key = keyboardEventMatch[1].toLowerCase();
    let blockType, fieldName, fieldValue;
    
    if (['up', 'down', 'left', 'right'].includes(key)) {
      blockType = "keyboard_when_key_pressed";
      fieldName = "KEY";
      fieldValue = key;
    } else {
      blockType = "keyboard_when_custom_key_pressed";
      fieldName = "CUSTOM_KEY";
      fieldValue = key;
    }
    
    if (addBlockToWorkspace(blockType, { [fieldName]: fieldValue })) {
      return `✅ **Keyboard Event Added!**

Added keyboard event block:
• **Trigger**: Press ${key.toUpperCase()} key
• **Type**: ${blockType.replace('_', ' ')}
• **Ready**: Connect action blocks to this event!

**Next step**: Add motor, LED, servo, or other action blocks and connect them to this keyboard event.`;
    } else {
      return "⚠️ **Failed to Add Keyboard Event**\n\nCould not add keyboard event block. Please try again.";
    }
  }
  
  // Hint command - delegate to Gemini API for intelligent hints
  if (lower.includes("hint") || lower.includes("help me") || lower.includes("stuck")) {
    console.log("💡 Hint request detected - delegating to Gemini API for intelligent hints");
    return null; // Let Gemini handle it
  }
  
  // Explain command
  if (lower.includes("explain") || lower.includes("what does") || lower.includes("how does")) {
    return generateExplainResponse();
  }
  
  // Reset hint level when user asks for help
  if (lower.includes("start over") || lower.includes("reset hints")) {
    setHintLevel(1);
    return "🔄 **Hint Level Reset**\n\nHint level reset to 1. Ask for hints to get step-by-step guidance!";
  }

  // Handle questions about chatbot's purpose
  if (lower.includes("what are you") || lower.includes("who are you") || lower.includes("robot only") || lower.includes("purpose")) {
    return `🤖 **I'm Neo, your Magicbit robot programming assistant!**

**My job is to help you:**
🔧 Program robots using Magicbit blocks
🔍 Debug and fix issues in your robot code
💡 Learn step-by-step with progressive hints
📚 Understand how blocks work

**I can help with:**
• Creating robot movement programs
• Adding sensors and actuators
• Debugging robot issues
• Learning programming concepts
• Building interactive robot projects

**I can't help with:**
❌ Recipes, cooking, or food
❌ Weather, news, or general chat
❌ Games, entertainment, or jokes
❌ School homework (unless robot-related)
❌ Other topics outside robot programming

**Ready to build some robots?**
Try asking me to help you create a robot that moves when you press a key! 🚀`;
  }

// clear display
  if (lower === "clear display") {
    if (addBlockToWorkspace("magicbit_clear_display")) {
      return "✅ **Block Added**\n\nAdded `clear display` block to your workspace.";
    }
    return "⚠️ **Failed to Add Block**\n\nCould not add clear display block. Please try again.";
  }
//digital pin
   const digitalMatch = lower.match(/(?:set|add)\s+digital\s+pin\s+(?:to\s+)?(\d+)\s+(high|low)/i);
   if (digitalMatch) {
   const pin = digitalMatch[1];
   const state = digitalMatch[2].toUpperCase();
   if (addBlockToWorkspace("magicbit_set_digital", { PIN: pin, LEVEL: state })) {
     return `✅ **Block Added**\n\nAdded \`set digital pin ${pin} to ${state}\` block to your workspace.`;
  }
  return "⚠️ **Failed to Add Block**\n\nCould not add set digital pin block. Please try again.";
}
// turn right
  
const turnRightMatch = lower.match(/turn\s+right\s+(\d+)(?:\s+degrees?)?/i);
  if (turnRightMatch) {
const angle = turnRightMatch[1];
if (addBlockToWorkspace("magicbit_motor", { SIDE: "LEFT", DIR: "FWD", SPEED: 50 })) {
  return `✅ **Block Added**\n\nAdded \`turn right\` block (left motor forward at 50% speed) to your workspace.`;
}
return "⚠️ **Failed to Add Block**\n\nCould not add turn right block. Please try again.";
}

//turn left
const turnLeftMatch = lower.match(/turn\s+left\s+(\d+)(?:\s+degrees?)?/i);
if (turnLeftMatch) {
const angle = turnLeftMatch[1];
if (addBlockToWorkspace("magicbit_motor", { SIDE: "RIGHT", DIR: "FWD", SPEED: 50 })) {  
  return `✅ **Block Added**\n\nAdded \`turn left\` block (right motor forward at 50% speed) to your workspace.`;
}
return "⚠️ **Failed to Add Block**\n\nCould not add turn left block. Please try again.";
}

// match "read analog pin 32"
const analogMatch = lower.match(/read\s+analog\s+pin\s+(\d+)/i);
if (analogMatch) {
  const pin = analogMatch[1];
  if (addBlockToWorkspace("magicbit_read_analog", { PIN: pin })) {
    return `✅ Added *read analog pin ${pin}* block.`;
  }
  return "⚠️ Failed to add analog read block.";
}

// match: set pwm pin 15 as 120
const pwmMatch = lower.match(/set\s+pwm\s+pin\s+(\d+)\s+as\s+(\d+)/i);
if (pwmMatch) {
const pin = pwmMatch[1];
const value = pwmMatch[2];
if (addBlockToWorkspace("magicbit_set_pwm", { PIN: pin, VALUE: value })) {
  return `✅ Added *set PWM pin ${pin} as ${value}* block.`;
}
return "⚠️ Failed to add set PWM block.";
}

// match: set servo on pin 15 angle 90
const servoMatch = lower.match(/set\s+servo\s+(?:on\s+)?pin\s+(\d+)\s+angle\s+(\d+)/i);
if (servoMatch) {
const pin = servoMatch[1];
const angle = servoMatch[2];
if (addBlockToWorkspace("magicbit_set_servo", { PIN: pin, ANGLE: angle })) {
  return `✅ **Block Added**\n\nAdded \`set servo on pin ${pin} angle ${angle}\` block to your workspace.`;
}
return "⚠️ **Failed to Add Block**\n\nCould not add servo block. Please try again.";
}


// match: sense touch on pin 4
const touchMatch = lower.match(/sense\s+touch\s+on\s+pin\s+(\d+)/i);
if (touchMatch) {
const pin = touchMatch[1];
if (addBlockToWorkspace("magicbit_touch", { PIN: pin })) {
  return `✅ Added *sense touch on pin ${pin}* block.`;
}
return "⚠️ Failed to add sense touch block.";
}

// match: read button left
const buttonMatch = lower.match(/read\s+button\s+(left|right)/i);
if (buttonMatch) {
const button = buttonMatch[1];
if (addBlockToWorkspace("magicbit_read_button", { BUTTON: button })) {
  return `✅ Added *read button ${button}* block.`;
}
return "⚠️ Failed to add read button block.";
}

// match: read ultrasonic at pin 5
const ultrasonicMatch = lower.match(/read\s+ultrasonic\s+(?:at\s+)?pin\s+(\d+)/i);
if (ultrasonicMatch) {
const pin = ultrasonicMatch[1];
if (addBlockToWorkspace("magicbit_ultrasonic", { PIN: pin })) {
  return `✅ Added *read ultrasonic at pin ${pin}* block.`;
}
return "⚠️ Failed to add ultrasonic block.";
}



//move

  const moveMatch = lower.match(/move (\d+) steps/);
  if (moveMatch) {
    const steps = moveMatch[1];
    if (addBlockToWorkspace("magicbit_motor", { SIDE: "LEFT", DIR: "FWD", SPEED: 50 })) {
      return `✅ Added *move forward* block with left motor at 50% speed.`;
    }
    return "⚠️ Failed to add move block.";
  }
  //display

  const displayTextMatch = lower.match(/display text ["']?(.+?)["']? at x (\d+) y (\d+)/);
  if (displayTextMatch) {
    const message = displayTextMatch[1];
    const x = displayTextMatch[2];
    const y = displayTextMatch[3];
    if (addBlockToWorkspace("magicbit_display_text", { TEXT: message, X: x, Y: y })) {
      return `✅ **Block Added**\n\nAdded \`display text "${message}" at (${x},${y})\` block to your workspace.`;
    }
    return "⚠️ **Failed to Add Block**\n\nCould not add display text block. Please try again.";
  }

  // simple info command
  if (lower.includes("magicbit blocks") || lower.includes("list blocks")) {
    return `🟦 **Available Magicbit Blocks**\n\n${blockList}`;
  }

  // show current blocks
  if (lower.includes("show blocks") || lower.includes("current blocks") || lower.includes("what blocks")) {
    const workspace = (workspaceRef && workspaceRef.current) ? workspaceRef.current : Blockly.getMainWorkspace();
    if (workspace) {
      const blocks = workspace.getAllBlocks(false);
    const currentXML = getCurrentWorkspaceXML();
      
      if (blocks.length > 0) {
        const xmlText = currentXML ? Blockly.Xml.domToText(currentXML) : "XML not available";
        return `📋 **Current Blocks in Workspace**

**Block Count**: ${blocks.length} blocks

**Block Types**:
${blocks.map((block, index) => `• ${index + 1}. ${block.type} (${block.id})`).join('\n')}

**XML Representation**:
\`\`\`xml
${xmlText}
\`\`\``;
    } else {
        return "📋 **Current Blocks**\n\nNo blocks currently in the workspace.";
      }
    } else {
      return "📋 **Current Blocks**\n\nWorkspace not available.";
    }
  }

  // clear workspace
  if (lower.includes("clear") || lower.includes("clear all") || lower.includes("reset")) {
    const workspace = (workspaceRef && workspaceRef.current) ? workspaceRef.current : Blockly.getMainWorkspace();
    if (workspace) {
      workspace.clear();
      workspace.render();
      return "🧹 **Workspace Cleared!**\n\nAll blocks have been removed from the workspace.";
    }
    return "⚠️ **Failed to Clear Workspace**\n\nCould not clear the workspace. Please try again.";
  }

  // Handle LED blinking requests with specific patterns - DISABLED, using Gemini instead
  console.log(`🔍 LED patterns disabled - using Gemini AI for LED requests`);
  
  // Check if this is an LED blinking request to let Gemini handle it
  const isLedBlinkRequest = lower.includes("led") && (lower.includes("blink") || lower.includes("repeat") || lower.includes("times"));
  if (isLedBlinkRequest) {
    console.log(`🔍 LED blinking request detected - delegating to Gemini AI`);
    return null; // Let Gemini handle it
  }
  
  // Original LED pattern matching code (commented out - using Gemini instead)
  /*
  const ledBlinkMatch = lower.match(/led\s+blink(?:ing)?\s+(\d+)\s+times?/i);
  const ledBlinkRepeatMatch = lower.match(/led\s+blink(?:ing)?\s+with\s+(\d+)\s+repeat/i);
  const ledBlinkRepeatMatch2 = lower.match(/led\s+blink(?:ing)?\s+(\d+)\s+repeat/i);
  const ledBlinkRepeatMatch3 = lower.match(/led\s+blink(?:ing)?\s+repeat\s+(\d+)\s+times?/i);
  
  if (ledBlinkMatch || ledBlinkRepeatMatch || ledBlinkRepeatMatch2 || ledBlinkRepeatMatch3) {
    const times = parseInt(ledBlinkMatch?.[1] || ledBlinkRepeatMatch?.[1] || ledBlinkRepeatMatch2?.[1] || ledBlinkRepeatMatch3?.[1]);
    const pin = "13"; // Default pin for LED
    
    console.log(`🔧 LED Blink Pattern Matched:`);
    console.log(`  - ledBlinkMatch: ${ledBlinkMatch ? ledBlinkMatch[0] : 'none'}`);
    console.log(`  - ledBlinkRepeatMatch: ${ledBlinkRepeatMatch ? ledBlinkRepeatMatch[0] : 'none'}`);
    console.log(`  - ledBlinkRepeatMatch2: ${ledBlinkRepeatMatch2 ? ledBlinkRepeatMatch2[0] : 'none'}`);
    console.log(`  - ledBlinkRepeatMatch3: ${ledBlinkRepeatMatch3 ? ledBlinkRepeatMatch3[0] : 'none'}`);
    console.log(`  - Times: ${times}`);
    
    // First add keyboard event block
    if (!addBlockToWorkspace("keyboard_when_custom_key_pressed", { CUSTOM_KEY: "space" })) {
      return "⚠️ **Failed to Create LED Blink Sequence**\n\nCould not add keyboard event block. Please try again.";
    }
    
    // Create multiple LED blink sequences with proper connections
    let success = true;
    for (let i = 0; i < times; i++) {
      // HIGH state block
      if (!addBlockToWorkspace("magicbit_set_digital", { PIN: pin, LEVEL: "HIGH" }, [20, 20], true)) {
        success = false;
        break;
      }
      // Delay after HIGH
      if (!addBlockToWorkspace("delay_block", { DELAY: "0.5" }, [20, 20], true)) {
        success = false;
        break;
      }
      // LOW state block
      if (!addBlockToWorkspace("magicbit_set_digital", { PIN: pin, LEVEL: "LOW" }, [20, 20], true)) {
        success = false;
        break;
      }
      // Delay after LOW (except after last blink)
      if (i < times - 1) {
        if (!addBlockToWorkspace("delay_block", { DELAY: "0.5" }, [20, 20], true)) {
          success = false;
          break;
        }
      }
    }
    
    // Connect all blocks in proper sequence
    if (success) {
      const workspace = (workspaceRef && workspaceRef.current) ? workspaceRef.current : Blockly.getMainWorkspace();
      if (workspace) {
        const blocks = workspace.getAllBlocks(false);
        
        // Sort blocks by their position (top to bottom)
        blocks.sort((a, b) => a.getRelativeToSurfaceXY().y - b.getRelativeToSurfaceXY().y);
        
        console.log("🔧 Connecting blocks in sequence:", blocks.map(b => b.type));
        
        // Connect keyboard event to first action block
        const keyboardBlock = blocks.find(b => b.type === 'keyboard_when_custom_key_pressed');
        const actionBlocks = blocks.filter(b => b.type !== 'keyboard_when_custom_key_pressed');
        
        if (keyboardBlock && actionBlocks.length > 0) {
          try {
            const doInput = keyboardBlock.getInput('DO');
            if (doInput && doInput.connection) {
              doInput.connection.connect(actionBlocks[0].previousConnection);
              console.log("✅ Connected keyboard event to first action block");
            }
          } catch (connectErr) {
            console.log("⚠️ Could not connect keyboard event:", connectErr.message);
          }
        }
        
        // Connect action blocks in sequence
        for (let i = 0; i < actionBlocks.length - 1; i++) {
          try {
            const currentBlock = actionBlocks[i];
            const nextBlock = actionBlocks[i + 1];
            
            if (currentBlock.nextConnection && nextBlock.previousConnection) {
              currentBlock.nextConnection.connect(nextBlock.previousConnection);
              console.log(`✅ Connected ${currentBlock.type} to ${nextBlock.type}`);
            }
          } catch (connectErr) {
            console.log(`⚠️ Could not connect blocks ${i} to ${i + 1}:`, connectErr.message);
          }
        }
        
        workspace.render();
      }
    }
    
    if (success) {
      // Verify blocks were actually added
      const workspace = (workspaceRef && workspaceRef.current) ? workspaceRef.current : Blockly.getMainWorkspace();
      const blocks = workspace ? workspace.getAllBlocks(false) : [];
      
      return `✅ **LED Blinking Sequence Created!**

Created complete LED blink program:
• **Keyboard Event**: Press SPACE key to trigger
• **LED Blink**: ${times} complete cycles on pin ${pin}
• **Pattern**: HIGH → 0.5s delay → LOW → 0.5s delay
• **Repeated**: ${times} times (${times * 4} action blocks + 1 keyboard event)
• **Blocks Added**: ${blocks.length} blocks in workspace

**Ready to test!** Press the SPACE key to see your LED blink ${times} times!

💡 **Debug Info**: Check the console logs to see detailed block creation process.`;
    } else {
      return "⚠️ **Failed to Create LED Blink Sequence**\n\nCould not add all blocks. Please try again.";
    }
  }

  // Handle simple LED blinking requests (without specifying times)
  if ((lower.includes("led blink") || lower.includes("blink led")) && 
      !lower.includes("times") && !lower.includes("repeat")) {
    const pin = "13"; // Default pin for LED
    
    // First add keyboard event block
    if (!addBlockToWorkspace("keyboard_when_custom_key_pressed", { CUSTOM_KEY: "space" })) {
      return "⚠️ **Failed to Create LED Blink**\n\nCould not add keyboard event block. Please try again.";
    }
    
    // Create simple LED blink sequence (1 cycle) with proper connections
    let success = true;
    if (!addBlockToWorkspace("magicbit_set_digital", { PIN: pin, LEVEL: "HIGH" }, [20, 20], true)) {
      success = false;
    }
    if (success && !addBlockToWorkspace("delay_block", { DELAY: "0.5" }, [20, 20], true)) {
      success = false;
    }
    if (success && !addBlockToWorkspace("magicbit_set_digital", { PIN: pin, LEVEL: "LOW" }, [20, 20], true)) {
      success = false;
    }
    if (success && !addBlockToWorkspace("delay_block", { DELAY: "0.5" }, [20, 20], true)) {
      success = false;
    }
    
    // Connect all blocks in proper sequence
    if (success) {
      const workspace = (workspaceRef && workspaceRef.current) ? workspaceRef.current : Blockly.getMainWorkspace();
      if (workspace) {
        const blocks = workspace.getAllBlocks(false);
        
        // Sort blocks by their position (top to bottom)
        blocks.sort((a, b) => a.getRelativeToSurfaceXY().y - b.getRelativeToSurfaceXY().y);
        
        console.log("🔧 Connecting blocks in sequence:", blocks.map(b => b.type));
        
        // Connect keyboard event to first action block
        const keyboardBlock = blocks.find(b => b.type === 'keyboard_when_custom_key_pressed');
        const actionBlocks = blocks.filter(b => b.type !== 'keyboard_when_custom_key_pressed');
        
        if (keyboardBlock && actionBlocks.length > 0) {
          try {
            const doInput = keyboardBlock.getInput('DO');
            if (doInput && doInput.connection) {
              doInput.connection.connect(actionBlocks[0].previousConnection);
              console.log("✅ Connected keyboard event to first action block");
            }
          } catch (connectErr) {
            console.log("⚠️ Could not connect keyboard event:", connectErr.message);
          }
        }
        
        // Connect action blocks in sequence
        for (let i = 0; i < actionBlocks.length - 1; i++) {
          try {
            const currentBlock = actionBlocks[i];
            const nextBlock = actionBlocks[i + 1];
            
            if (currentBlock.nextConnection && nextBlock.previousConnection) {
              currentBlock.nextConnection.connect(nextBlock.previousConnection);
              console.log(`✅ Connected ${currentBlock.type} to ${nextBlock.type}`);
            }
          } catch (connectErr) {
            console.log(`⚠️ Could not connect blocks ${i} to ${i + 1}:`, connectErr.message);
          }
        }
        
        workspace.render();
      }
    }
    
    if (success) {
      // Verify blocks were actually added
      const workspace = (workspaceRef && workspaceRef.current) ? workspaceRef.current : Blockly.getMainWorkspace();
      const blocks = workspace ? workspace.getAllBlocks(false) : [];
      
      return `✅ **LED Blink Created!**

Created LED blink program:
• **Keyboard Event**: Press SPACE key to trigger
• **LED Blink**: 1 cycle on pin ${pin}
• **Pattern**: HIGH → 0.5s delay → LOW → 0.5s delay
• **Blocks Added**: ${blocks.length} blocks in workspace

**Ready to test!** Press the SPACE key to see your LED blink!

💡 **Debug Info**: Check the console logs to see detailed block creation process.`;
    } else {
      return "⚠️ **Failed to Create LED Blink**\n\nCould not add all blocks. Please try again.";
    }
  }
  */

  // help command
  if (lower.includes("help") || lower.includes("what can you do")) {
    return `🤖 **I'm your Magicbit robot programming assistant!** 

🔍 **Smart Features**
• **Debug** - Analyze your blocks for common issues
• **Hint** - Get step-by-step guidance (Level 1 → 2 → Reveal)
• **Explain** - Learn what your blocks do and how they work
• **Help** - Show this command reference

📋 **Commands**
• "show blocks" - See current blocks in workspace
• "clear" - Clear all blocks
• "magicbit blocks" - List available block types with parameters
• "debug" or "why doesn't it work" - Check for issues
• "hint" or "help me" - Get progressive hints
• "explain" or "what does this do" - Understand your blocks

💬 **Robot Programming Examples**
• "LED blink" or "LED blink 5 times" - Create LED blinking with keyboard control
• "Add keyboard event for space key" - Add keyboard trigger
• "Add a servo block that turns to 90 degrees on pin 15"
• "Make the robot move forward when up arrow is pressed"
• "Add a delay of 2 seconds"
• "Show text 'Hello' at position x=10, y=20"
• "Set pin 13 to HIGH"
• "Add a NeoPixel on pin 18 with red color (255,0,0)"
• "Read analog value from pin 32"
• "When 'a' key is pressed, turn the robot left"

⚠️ **Important**
I only help with Magicbit robot programming. I can't help with recipes, weather, games, or other topics.

🔧 **Capabilities**
• I can modify existing blocks or create new ones based on your requests!
• I have full parameter details for all blocks, so I can create more accurate code.
• For button events: blocks work as event handlers, so no loops needed!`;
  }

  return null;
};

const handleSend = async (e, captureScreenshotForHelp = false) => {
  if (e && e.preventDefault) e.preventDefault();
  if (!input.trim()) return;

  // Capture screenshot if this is a help/debug request
  let screenshot = null;
  if (captureScreenshotForHelp || input.toLowerCase().includes('help') || input.toLowerCase().includes('debug')) {
    console.log('📸 Capturing screenshot for help/debug request...');
    screenshot = await captureScreenshot();
    if (screenshot) {
      setScreenshots((prev) => [...prev, screenshot]);
    }
  }

  const userMessage = { 
    role: "user", 
    text: input,
    screenshot: screenshot ? screenshot.id : null
  };
  setMessages((prev) => [...prev, userMessage]);
  setInput("");
  setLoading(true);

  const localResponse = handleCommand(input);
  console.log(`🔍 Local response: ${localResponse ? 'FOUND' : 'NULL'}`);
  if (localResponse) {
    console.log(`✅ Using local response: ${localResponse.substring(0, 50)}...`);
    setMessages((prev) => [...prev, { role: "ai", text: localResponse }]);
    setLoading(false);
    return;
  }

  console.log(`⚠️ No local pattern matched, falling back to Gemini AI`);
  // fallback to Gemini with block list included
  try {
    const apiKey = "AIzaSyD2o7sXV8577lISSvLVG4YbQkXdNM5zh-Q";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    // Get current workspace XML
    const currentXML = getCurrentWorkspaceXML();
    const currentXMLString = currentXML ? Blockly.Xml.domToText(currentXML) : "No existing blocks";
    
    // Get user complexity level for age-appropriate responses
    const complexity = getResponseComplexity();

    const payload = {
contents: [{
  role: "user",
  parts: [{
         text: `You are a Blockly assistant for Magicbit robot programming ONLY. 

**CRITICAL: If the user asks about anything OTHER than robot programming (like recipes, weather, news, games, etc.), respond with exactly this message:**
"OFF_TOPIC_REDIRECT"

**USER AGE COMPLEXITY LEVEL: ${complexity}**

**RESPONSE STYLE EXAMPLES:**

For 'simple' (under 12):
- Use friendly, encouraging language
- "When Up key pressed → Move forward at 50%. Both wheels go forward at the same time, making the robot move straight ahead."
- "Why it works: Simple movement control! We map pressing the 'Up' key to forward motion with equal speed on both wheels."

For 'intermediate' (12-15):
- Use balanced language with some technical detail
- "When Up key pressed → Move forward at 50%. Both wheels go forward at the same time, making the robot move straight ahead."
- "Why it works: Simple movement control! We map pressing the 'Up' key to forward motion with equal speed on both wheels."

For 'advanced' (15+):
- Use concise, technical language
- "Why doesn't it move? Smallest fix: change turn-left block to forward 50%."
- "Checklist (3): battery on, Live focus, key=Up."

**ADAPT YOUR RESPONSE STYLE TO THE COMPLEXITY LEVEL ABOVE.**

**Available Magicbit blocks:**
${blockList}

**Current workspace XML:**
${currentXMLString}

**User request:** ${input}

**DEBUG FUNCTIONALITY:**
- For debug requests (like "debug", "why doesn't it work", "what's wrong", "not working", "problem"):
  - Analyze the current workspace XML for common issues
  - Check for missing keyboard events, disconnected blocks, invalid parameters
  - Provide specific, actionable solutions based on the user's complexity level
  - Respond with helpful text explanations, NOT XML blocks

**HINT FUNCTIONALITY:**
- For hint requests (like "hint", "help me", "stuck"):
  - Provide progressive hints based on current workspace state
  - Start with basic guidance and escalate to more detailed help
  - Adapt hints to user's complexity level
  - Respond with helpful text explanations, NOT XML blocks

**IMPORTANT RULES:**
1. ONLY help with Magicbit robot programming
2. Use Magicbit blocks for robot actions + Standard Blockly control blocks for programming logic
3. ENCOURAGE use of control blocks: controls_repeat_ext, controls_whileUntil, controls_if, logic_compare, procedures_defnoreturn
4. For user input events, use keyboard_when_key_pressed or keyboard_when_custom_key_pressed
5. If user asks about non-robot topics, respond with "OFF_TOPIC_REDIRECT"
6. For debug/analysis requests: Respond with helpful text explanations, NOT XML blocks

**LED BLINKING PATTERNS:**
- For LED blinking requests, use APPROPRIATE control structure:
  - **For user-triggered blinking**: keyboard_when_custom_key_pressed(SPACE) + controls_repeat_ext(N times)
  - **For continuous blinking**: controls_whileUntil(true) + controls_repeat_ext(N times)
  - **For simple one-time blinking**: keyboard_when_custom_key_pressed(SPACE) + direct sequence
- Create sequence: HIGH → delay(0.5) → LOW → delay(0.5) → repeat N times
- Use pin 13, delay 0.5 seconds
- Generate complete XML with proper closing tags
- **IMPORTANT**: Do NOT use "controls_forever" - use "controls_whileUntil" instead
- Examples:
  - User-triggered: <keyboard_when_custom_key_pressed><statement name="DO"><controls_repeat_ext><statement name="DO"><magicbit_set_digital>...</magicbit_set_digital></statement></controls_repeat_ext></statement></keyboard_when_custom_key_pressed>
  - Continuous: <controls_whileUntil><value name="WHILE"><block type="logic_boolean"><field name="BOOL">TRUE</field></block></value><statement name="DO"><controls_repeat_ext><statement name="DO"><magicbit_set_digital>...</magicbit_set_digital></statement></controls_repeat_ext></statement></controls_whileUntil>

6. For debug/analysis requests: Respond with helpful text explanations, NOT XML blocks
7. For block creation requests: Reply ONLY with valid Blockly XML using only the available Magicbit blocks. Do not explain or use markdown.

**CRITICAL XML REQUIREMENTS:**
- For block creation requests, return ONLY the XML code
- Do NOT include explanatory text before or after the XML
- Do NOT wrap XML in markdown code blocks (triple backticks xml)
- Start directly with <xml and end with </xml>
- Example format: <xml xmlns="https://developers.google.com/blockly/xml">...</xml>

**RESPONSE FORMATTING BASED ON COMPLEXITY:**
- For 'simple': Use friendly, encouraging language with clear explanations
- For 'intermediate': Use balanced language with some technical detail and clear explanations  
- For 'advanced': Use concise, technical language with minimal explanation

**IMPORTANT**: Adapt your response style to match the complexity level above.`
  }]
}],
generationConfig: {
  temperature: 0.2,
  maxOutputTokens: 2000
}
};

    // Console logging for AI API request
    console.log("🤖 AI API Request Details:");
    console.log("📡 URL:", url);
    console.log("📝 User Input:", input);
    console.log("🔧 Current Workspace XML:", currentXMLString);
    console.log("📦 Request Payload:", JSON.stringify(payload, null, 2));
    console.log("⏰ Request Timestamp:", new Date().toISOString());


    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    // Console logging for API response
    console.log("📡 API Response Status:", res.status, res.statusText);
    console.log("⏰ Response Timestamp:", new Date().toISOString());

    if (!res.ok) throw new Error(`Gemini error: ${res.status}`);

    const data = await res.json();
    console.log("📦 Raw API Response:", JSON.stringify(data, null, 2));
    
    const aiAnswer =
      data.candidates?.[0]?.content?.parts?.[0]?.text ??
      "⚠️ No answer from Gemini.";
    
    console.log("🤖 AI Answer:", aiAnswer);

    // Check if AI detected off-topic request
    if (aiAnswer.trim() === "OFF_TOPIC_REDIRECT") {
      setMessages((prev) => [...prev, { role: "ai", text: generateRedirectResponse(input) }]);
      setLoading(false);
      return;
    }

    let rawXml = aiAnswer.trim();
    
    // Enhanced XML extraction logic
    let extractedXml = null;
    
    // First, try to extract XML from markdown code blocks
    console.log("🔍 Looking for ```xml code blocks...");
    const xmlCodeBlockMatch = rawXml.match(/```xml\s*([\s\S]*?)```/);
    if (xmlCodeBlockMatch) {
      extractedXml = xmlCodeBlockMatch[1].trim();
      console.log("🔍 Extracted XML from ```xml block:", extractedXml.substring(0, 100));
      console.log("🔍 XML extraction successful!");
    } else {
      console.log("🔍 No ```xml code block found");
    }
    
    // Check for generic ``` code blocks
    if (!extractedXml) {
      const codeBlockMatch = rawXml.match(/```\s*([\s\S]*?)```/);
      if (codeBlockMatch) {
        const codeContent = codeBlockMatch[1].trim();
        if (codeContent.startsWith("<xml")) {
          extractedXml = codeContent;
          console.log("🔍 Extracted XML from generic code block:", extractedXml.substring(0, 100));
        }
      }
    }
    
    // Check for XML directly in the response
    if (!extractedXml && rawXml.startsWith("<xml")) {
      extractedXml = rawXml;
      console.log("🔍 Using XML directly from response:", extractedXml.substring(0, 100));
    }
    
    // Try to extract XML from anywhere in the response
    if (!extractedXml) {
      const xmlMatch = rawXml.match(/<xml[\s\S]*?<\/xml>/);
      if (xmlMatch) {
        extractedXml = xmlMatch[0];
        console.log("🔍 Extracted XML from anywhere in response:", extractedXml.substring(0, 100));
      }
    }

    // Process the extracted XML
    console.log("🔍 Checking if extractedXml exists:", !!extractedXml);
    if (extractedXml) {
      console.log("🔍 Valid XML detected, processing...");
  try {
    // Get current workspace state before update
    const currentXML = getCurrentWorkspaceXML();
    const currentXMLString = currentXML ? Blockly.Xml.domToText(currentXML) : "";
    
    // Replace the entire workspace with the new XML
    console.log("🔍 Calling replaceWorkspaceWithXML with extracted XML");
    console.log("🔍 Extracted XML length:", extractedXml.length);
    console.log("🔍 About to call replaceWorkspaceWithXML function");
    console.log("🔍 Current workspaceRef in scope:", workspaceRef);
    console.log("🔍 Current workspaceRef.current:", workspaceRef?.current);
    
    console.log("🔍 About to call replaceWorkspaceWithXML...");
    const updateResult = replaceWorkspaceWithXML(extractedXml);
    console.log("🔍 replaceWorkspaceWithXML returned:", updateResult);
    console.log("🔍 Function call completed");
    
    if (updateResult) {
      // Check if workspace actually changed
      const newXML = getCurrentWorkspaceXML();
      const newXMLString = newXML ? Blockly.Xml.domToText(newXML) : "";
      
      if (newXMLString !== currentXMLString) {
      setMessages((prev) => [...prev, { role: "ai", text: "✅ Workspace updated with new blocks!" }]);
      } else {
        setMessages((prev) => [...prev, { role: "ai", text: "⚠️ No changes made to workspace. The blocks may already exist or there was an issue with the update." }]);
      }
    } else {
      setMessages((prev) => [...prev, { role: "ai", text: "⚠️ Failed to update workspace." }]);
    }
    setLoading(false);
    return;
  } catch (err) {
    console.error("XML Parse Error:", err);
    setMessages((prev) => [...prev, { role: "ai", text: "⚠️ Failed to parse XML blocks." }]);
    setLoading(false);
    return;
    }
} else {
  // If no XML was extracted, show the text response
  console.log("🔍 No XML detected in response - showing text response");
  setMessages((prev) => [...prev, { role: "ai", text: aiAnswer }]);
  setLoading(false);
}
  } catch (err) {
    console.error("❌ AI API Error:", err);
    console.error("❌ Error Details:", {
      message: err.message,
      stack: err.stack,
      timestamp: new Date().toISOString(),
      userInput: input,
      url: url
    });
    setMessages((prev) => [
      ...prev,
      { role: "ai", text: "⚠️ Sorry, an AI error occurred. Please try again later." },
    ]);
    setLoading(false);
  }
};

  // Don't render if not visible
  if (!visible) {
    return null;
  }

  return (
    <div className={getChatbotClasses()}>
      {/* Image Only State - Click to expand */}
      {!isExpanded && (
        <div
          className="chatbot-image-only"
          onClick={toggleExpanded}
          role="button"
          aria-label="Open Neo AI Chatbot"
          title="Open Neo AI Chatbot"
        >
          <Image
            src={chatbotImg}
            alt="Neo AI Assistant"
            width={60}
            height={60}
            className="chatbot-avatar-large"
          />
          <div className="avatar-status active"></div>
          {showHelperBubble && (
            <div className="chatbot-helper-bubble" onClick={(e) => e.stopPropagation()}>
              <div className="helper-text">Need a hand? Looks like I can help you out!</div>
              <button
                className="helper-close"
                aria-label="Dismiss assistant hint"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowHelperBubble(false);
                }}
              >
                ×
              </button>
              <div className="helper-arrow" />
            </div>
          )}
         
          {showFirstTimeTip && (
            <div className="chatbot-tooltip" role="status">
             
            </div>
          )}
        </div>
      )}

      {/* Expanded State - Full chatbot */}
      {isExpanded && (
        <div className="chatbot-main">
          {/* Header */}
          <div className="chatbot-header-modern">
            {/* Left side - dots grid */}
            <div className="dots-menu">
              <div className="dots-grid">
                <div className="dot"></div>
                <div className="dot"></div>
                <div className="dot"></div>
                <div className="dot"></div>
                <div className="dot"></div>
                <div className="dot"></div>
              </div>
            </div>

            {/* Center - Avatar and info */}
            <div className="header-center">
              <div className="avatar-container">
                <Image
                  src={chatbotImg}
                  alt="Neo AI"
                  width={32}
                  height={32}
                  className="avatar-img"
                />
                <div className="avatar-status active"></div>
              </div>
              <div className="user-info">
                <div className="user-name">Neo</div>
                <div className="user-status">AI Assistant</div>
              </div>
            </div>

            {/* Right side - close button */}
            <div className="header-controls">
              <button
                className="close-btn"
                onClick={toggleExpanded}
                title="Close chatbot"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M18 6L6 18M6 6l12 12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* No helper bubble while expanded */}

          {/* Messages area */}
          <div className="messages-container">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`message-wrapper ${msg.role === 'user' ? 'user-wrapper' : 'ai-wrapper'}`}
              >
                {msg.role === 'ai' && (
                  <div className="ai-avatar">
                    <Image
                      src={chatbotImg}
                      alt="Neo AI"
                      width={24}
                      height={24}
                      className="avatar-small"
                    />
                  </div>
                )}
                <div
                  className={`message-bubble ${msg.role === 'user' ? 'user-message' : 'ai-message'}`}
                >
                  <div className="message-content">
                    {msg.role === 'ai' ? formatAIMessage(msg.text) : msg.text}
                  </div>
                  
                  {/* Display screenshot if this user message has one */}
                  {msg.role === 'user' && msg.screenshot && (
                    <div className="screenshot-container">
                      {(() => {
                        const screenshot = screenshots.find(s => s.id === msg.screenshot);
                        return screenshot ? (
                          <div className="screenshot-wrapper">
                            <img 
                              src={screenshot.dataUrl} 
                              alt="Workspace screenshot" 
                              className="screenshot-image"
                              style={{
                                maxWidth: '100%',
                                maxHeight: '200px',
                                borderRadius: '8px',
                                border: '2px solid #e0e0e0',
                                marginTop: '8px'
                              }}
                            />
                            <div className="screenshot-label" style={{
                              fontSize: '12px',
                              color: '#666',
                              marginTop: '4px',
                              textAlign: 'center'
                            }}>
                              📸 Workspace screenshot captured
                            </div>
                          </div>
                        ) : null;
                      })()}
                    </div>
                  )}
                  
                  <div className="message-time">
                    {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                {msg.role === 'user' && (
                  <div className="user-avatar">
                    <div className="user-initial">
                      {username?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="message-wrapper ai-wrapper">
                <div className="ai-avatar">
                  <Image
                    src={chatbotImg}
                    alt="Neo AI"
                    width={24}
                    height={24}
                    className="avatar-small"
                  />
                </div>
                <div className="message-bubble ai-message typing">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Smart Chips */}
          <div className="smart-chips-container">
            <div className="smart-chips">
              <button
                className={`smart-chip ${selectedButton === 'debug' ? 'selected' : ''}`}
                onClick={() => handleButtonClick('debug', "debug my blocks", true)}
                title="Analyze blocks for issues"
                style={{
                  backgroundColor: selectedButton === 'debug' ? '#4285f4' : '',
                  color: selectedButton === 'debug' ? 'white' : '',
                  transform: selectedButton === 'debug' ? 'scale(1.05)' : '',
                  transition: 'all 0.3s ease'
                }}
              >
                🔍 Debug
              </button>
              <button
                className={`smart-chip ${selectedButton === 'hint' ? 'selected' : ''}`}
                onClick={() => handleButtonClick('hint', "give me a hint")}
                title={`Get hint (Level ${hintLevel})`}
                style={{
                  backgroundColor: selectedButton === 'hint' ? '#4285f4' : '',
                  color: selectedButton === 'hint' ? 'white' : '',
                  transform: selectedButton === 'hint' ? 'scale(1.05)' : '',
                  transition: 'all 0.3s ease'
                }}
              >
                💡 Hint {hintLevel}
              </button>
              <button
                className={`smart-chip ${selectedButton === 'explain' ? 'selected' : ''}`}
                onClick={() => handleButtonClick('explain', "explain these blocks")}
                title="Explain what blocks do"
                style={{
                  backgroundColor: selectedButton === 'explain' ? '#4285f4' : '',
                  color: selectedButton === 'explain' ? 'white' : '',
                  transform: selectedButton === 'explain' ? 'scale(1.05)' : '',
                  transition: 'all 0.3s ease'
                }}
              >
                📚 Explain
              </button>
              <button
                className={`smart-chip ${selectedButton === 'help' ? 'selected' : ''}`}
                onClick={() => handleButtonClick('help', "help", true)}
                title="Show available commands"
                style={{
                  backgroundColor: selectedButton === 'help' ? '#4285f4' : '',
                  color: selectedButton === 'help' ? 'white' : '',
                  transform: selectedButton === 'help' ? 'scale(1.05)' : '',
                  transition: 'all 0.3s ease'
                }}
              >
                ❓ Help
              </button>
              <button
                className={`smart-chip ${selectedButton === 'refresh' ? 'selected' : ''}`}
                onClick={() => {
                  setSelectedButton('refresh');
                  refreshChat();
                  setTimeout(() => setSelectedButton(null), 500);
                }}
                title="Start a new conversation"
                style={{
                  backgroundColor: selectedButton === 'refresh' ? '#4285f4' : '',
                  color: selectedButton === 'refresh' ? 'white' : '',
                  transform: selectedButton === 'refresh' ? 'scale(1.05)' : '',
                  transition: 'all 0.3s ease'
                }}
              >
                🔄 Refresh
              </button>
             
            </div>
          </div>

          {/* Input area */}
          <div className="input-container">
            {/* Selected tool indicator - like Gemini */}
            {selectedButton && (
              <div className="selected-tool-indicator" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 10px',
                backgroundColor: '#e8f0fe',
                border: '1px solid #4285f4',
                borderRadius: '20px',
                marginBottom: '8px',
                fontSize: '13px',
                color: '#1a73e8',
                width: 'fit-content'
              }}>
                <div style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  backgroundColor: '#4285f4',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px'
                }}>
                  {selectedButton === 'debug' && '🔍'}
                  {selectedButton === 'hint' && '💡'}
                  {selectedButton === 'explain' && '📚'}
                  {selectedButton === 'help' && '❓'}
                </div>
                <span style={{ fontWeight: '500', fontSize: '12px' }}>
                  {selectedButton === 'debug' && 'Debug Tool'}
                  {selectedButton === 'hint' && 'Hint Tool'}
                  {selectedButton === 'explain' && 'Explain Tool'}
                  {selectedButton === 'help' && 'Help Tool'}
                </span>
                {loading && (
                  <div style={{
                    width: '12px',
                    height: '12px',
                    border: '2px solid #4285f4',
                    borderTop: '2px solid transparent',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }}></div>
                )}
              </div>
            )}
            
            <div className="input-wrapper">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter') {
                    handleSend(e);
                  }
                }}
                placeholder="Hey! Can you help me with...."
                className="chatbot-input"
              />
              <button
                onClick={handleSend}
                className="send-btn"
                disabled={!input.trim()}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M3 21L21 12L3 3L7 12L3 21Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* CSS for loading animation */}
      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}