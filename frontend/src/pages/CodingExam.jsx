import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import io from 'socket.io-client';
import Peer from 'simple-peer';
import './compiler.css';

import API_URL from '../config/api';

const CodingExam = () => {
  const [language, setLanguage] = useState('java');
  const [problemId, setProblemId] = useState(1);
  const [solutionCode, setSolutionCode] = useState('');
  const [input, setInput] = useState('4');
  const [output, setOutput] = useState('');
  const [verdict, setVerdict] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('run');
  const [warnings, setWarnings] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [stream, setStream] = useState(null);

  const MAX_WARNINGS = 3;
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const socketRef = useRef(null);
  const videoRef = useRef(null);
  const peerRef = useRef(null);

  const COMPILER_URL = 'http://15.207.99.31:5000';

  // 1. Enter Fullscreen on Mount
  React.useEffect(() => {
    const enterFullscreen = async () => {
      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } catch (err) {
        console.error("Fullscreen blocked:", err);
      }
    };
    // Attempt to enter fullscreen (might fail without user interaction, handled by overlay)
    enterFullscreen();
  }, []);

  // 1.5. Initialize Video Proctoring
  React.useEffect(() => {
    const initializeProctoring = async () => {
      try {
        // Request webcam access
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });

        setStream(mediaStream);

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }

        // Connect to Socket.io
        socketRef.current = io(API_URL, {
          withCredentials: true
        });

        socketRef.current.emit('student-join', {
          userId: user?.id,
          userName: user?.fullName
        });

        // WebRTC Setup - Listen for admin's offer
        socketRef.current.on('offer', async ({ offer, adminSocketId }) => {
          console.log('📡 Received offer from admin');

          // Clean up any existing peer connection
          if (peerRef.current) {
            peerRef.current.destroy();
          }

          // Create peer connection as answerer (student side)
          peerRef.current = new Peer({
            initiator: false,
            trickle: false,
            stream: mediaStream, // Send webcam stream to admin
            config: {
              iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
              ]
            }
          });

          // Send answer back to admin
          peerRef.current.on('signal', (answer) => {
            console.log('📡 Sending answer to admin');
            socketRef.current.emit('answer', {
              answer,
              adminSocketId
            });
          });

          peerRef.current.on('connect', () => {
            console.log('✅ WebRTC connected with admin');
          });

          peerRef.current.on('error', (err) => {
            console.error('❌ WebRTC error:', err);
          });

          // Signal the offer to establish connection
          peerRef.current.signal(offer);
        });

        console.log('✅ Proctoring initialized successfully');

      } catch (error) {
        console.error('Error accessing webcam:', error);
        alert('⚠️ Camera Access Required\n\nYou must allow camera access to take this test.\n\nPlease refresh and allow camera permission.');
        navigate('/dashboard');
      }
    };

    if (user) {
      initializeProctoring();
    }

    return () => {
      // Cleanup
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (peerRef.current) {
        peerRef.current.destroy();
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user, navigate]);

  // 2. Anti-Malpractice Event Listeners
  React.useEffect(() => {
    let lastHiddenTime = 0;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        lastHiddenTime = Date.now();
        handleWarning("⚠️ Tab switching detected! Stay on this screen.");
      }
    };

    const handleFocus = () => {
      // Check if user came back from another tab/window
      if (lastHiddenTime > 0 && (Date.now() - lastHiddenTime) > 100) {
        handleWarning("⚠️ You switched away from the exam!");
      }
    };

    const handleBlur = () => {
      handleWarning("⚠️ Window focus lost! Stay focused on the exam.");
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);

        // ZERO TOLERANCE - Immediate malpractice submission
        alert('🚨 MALPRACTICE DETECTED!\n\nExiting fullscreen is strictly prohibited.\nYour exam has been terminated.');

        // Immediate malpractice submission and redirect
        handleMalpracticeSubmission();
      } else {
        setIsFullscreen(true);
      }
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
    };

    const handleKeyDown = (e) => {
      // Block ALL Function Keys (F1-F12)
      if (e.key.startsWith('F') && e.key.length <= 3) {
        e.preventDefault();
        handleWarning("Function keys are disabled!");
        return;
      }

      // Block DevTools shortcuts
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
        (e.ctrlKey && e.key === 'u')
      ) {
        e.preventDefault();
        handleWarning("Developer tools are disabled!");
        return;
      }

      // Block Tab switching shortcuts
      if ((e.altKey && e.key === 'Tab') || (e.ctrlKey && e.key === 'Tab')) {
        e.preventDefault();
        handleWarning("Tab switching shortcuts are disabled!");
        return;
      }

      // Block Windows key combinations
      if (e.metaKey || (e.ctrlKey && e.metaKey)) {
        e.preventDefault();
        handleWarning("System shortcuts are disabled!");
        return;
      }

      // Block Alt key (for Alt+Tab prevention)
      if (e.altKey && !e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        return;
      }

      // Block Copy/Paste (optional - can uncomment if strict)
      if (e.ctrlKey && (e.key === 'c' || e.key === 'v' || e.key === 'x')) {
        e.preventDefault();
        // handleWarning("Copy-Paste is disabled!");
        return;
      }
    };

    const handleCopyPaste = (e) => {
      e.preventDefault();
    };

    // Add all event listeners
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("keydown", handleKeyDown, true); // Use capture phase
    document.addEventListener("copy", handleCopyPaste);
    document.addEventListener("paste", handleCopyPaste);
    document.addEventListener("cut", handleCopyPaste);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("copy", handleCopyPaste);
      document.removeEventListener("paste", handleCopyPaste);
      document.removeEventListener("cut", handleCopyPaste);
    };
  }, [warnings]);

  const handleWarning = (msg) => {
    setWarnings(prev => {
      if (prev >= MAX_WARNINGS) return prev; // Stop if already at max

      const newCount = prev + 1;
      alert(`⚠️ WARNING ${newCount}/${MAX_WARNINGS}: ${msg}`);

      // Auto re-enter fullscreen after warning
      setTimeout(() => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(err => {
            console.error("Auto-fullscreen failed:", err);
          });
        }
      }, 100);

      if (newCount >= MAX_WARNINGS) {
        setTimeout(() => handleSubmit(true), 500); // Force submit after delay
      }
      return newCount;
    });
  };

  // Problem definitions
  const problems = {
    1: {
      title: "Inverted Right Triangle Pattern",
      description: "Write a program to print an inverted right-angled triangle pattern using the * symbol. The number of rows n is given as input. The first row contains n stars, and each subsequent row contains one star less than the previous row.",
      example: {
        input: "4",
        output: "* * * *\n* * *\n* *\n*"
      },
      testCases: [
        { input: "4", expected: "* * * *\n* * *\n* *\n*" },
        { input: "3", expected: "* * *\n* *\n*" },
        { input: "5", expected: "* * * * *\n* * * *\n* * *\n* *\n*" }
      ],
      defaultInput: "4"
    },
    2: {
      title: "Spy Number",
      description: "Write a program to check whether a given number is a spy number. A number is called a spy number if the sum of its digits is equal to the product of its digits.",
      example: {
        input: "1124",
        output: "Spy Number"
      },
      testCases: [
        { input: "1124", expected: "Spy Number" },
        { input: "1231", expected: "Not a Spy Number" },
        { input: "1412", expected: "Spy Number" }
      ],
      defaultInput: "1124"
    },
    3: {
      title: "Reverse Words in a Sentence",
      description: "Given a sentence S containing words separated by spaces, print the sentence with the order of words reversed. You must keep the words same, only reverse their order.",
      example: {
        input: "i love coding",
        output: "coding love i"
      },
      testCases: [
        { input: "i love coding", expected: "coding love i" },
        { input: "hello world", expected: "world hello" },
        { input: "c programming is fun", expected: "fun is programming c" }
      ],
      defaultInput: "i love coding"
    },
    4: {
      title: "Check if Two Strings are Anagrams",
      description: "Given two strings S1 and S2, check whether they are anagrams of each other. Two strings are anagrams if they contain the same characters with the same frequency, but the order of characters can be different. Print \"YES\" if they are anagrams, otherwise print \"NO\".",
      example: {
        input: "listen\nsilent",
        output: "YES"
      },
      testCases: [
        { input: "listen\nsilent", expected: "YES" },
        { input: "triangle\nintegral", expected: "YES" },
        { input: "hello\nworld", expected: "NO" }
      ],
      defaultInput: "listen\nsilent"
    },
    5: {
      title: "Median of Two Sorted Arrays",
      description: "Given two sorted arrays nums1 and nums2 of size m and n respectively, return the median of the two sorted arrays. The median should be formatted to 5 decimal places.",
      example: {
        input: "1,3\n2",
        output: "2.00000"
      },
      testCases: [
        { input: "1,3\n2", expected: "2.00000" },
        { input: "1,2\n3,4", expected: "2.50000" },
        { input: "\n5,6,7,8", expected: "6.50000" }
      ],
      defaultInput: "1,3\n2"
    }
  };

  const currentProblem = problems[problemId];

  // Language configurations
  const languageConfig = {
    java: {
      name: 'Java',
      icon: '☕',
      solutionTemplate: `class Solution {
    String result;
    
    Solution(String input) {
        // Write your code here
        // Input is provided as constructor parameter
        // Store your output in 'result' variable
    }
}`,
      forbiddenPatterns: [
        { pattern: /System\.out\.print/i, message: '❌ System.out.print is not allowed!' },
        { pattern: /Scanner/i, message: '❌ Scanner is not allowed in Solution class!' },
        { pattern: /System\.in/i, message: '❌ System.in is not allowed!' },
        { pattern: /public\s+static\s+void\s+main/i, message: '❌ Do not write main method!' }
      ],
      instructions: [
        'Write your solution inside the Solution constructor',
        'Input is provided as a constructor parameter',
        'Store your output in the result variable',
        'DO NOT use Scanner, System.in, or BufferedReader',
        'DO NOT use System.out.print or System.out.println'
      ]
    },
    python: {
      name: 'Python',
      icon: '🐍',
      solutionTemplate: `class Solution:
    def __init__(self, input_data):
        # Write your code here
        # Input is provided as constructor parameter
        # Store your output in self.result
        pass`,
      forbiddenPatterns: [
        { pattern: /print\s*\(/i, message: '❌ print() is not allowed! Store output in self.result' },
        { pattern: /input\s*\(/i, message: '❌ input() is not allowed! Use the constructor parameter' },
        { pattern: /sys\.stdin/i, message: '❌ sys.stdin is not allowed in Solution class!' },
        { pattern: /if\s+__name__\s*==\s*['"']__main__['"']/i, message: '❌ Do not write main block!' }
      ],
      instructions: [
        'Write your solution inside the Solution __init__ method',
        'Input is provided as a constructor parameter',
        'Store your output in self.result',
        'DO NOT use print() or input()',
        'DO NOT use sys.stdin or sys.stdout'
      ]
    },
    c: {
      name: 'C',
      icon: '©️',
      solutionTemplate: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char* solve(char* input) {
    char* result = (char*)malloc(100 * sizeof(char));
    
    // Write your code here
    // Input is provided as parameter
    // Return your output as a dynamically allocated string
    
    return result;
}`,
      forbiddenPatterns: [
        { pattern: /\bprintf\s*\(/i, message: '❌ printf() is not allowed! Return the output string' },
        { pattern: /\bscanf\s*\(/i, message: '❌ scanf() is not allowed! Use the function parameter' },
        { pattern: /gets\s*\(/i, message: '❌ gets() is not allowed!' },
        { pattern: /int\s+main\s*\(/i, message: '❌ Do not write main function!' }
      ],
      instructions: [
        'Write your solution inside the solve() function',
        'Input is provided as a function parameter',
        'Return your output as a dynamically allocated string',
        'DO NOT use printf(), scanf(), or gets()',
        'DO NOT forget to allocate memory with malloc()'
      ]
    }
  };

  const currentConfig = languageConfig[language];

  // Get templates based on problem (implementations from previous code)
  const getTemplateForProblem = (lang, probId) => {
    if (probId === 1) {
      if (lang === 'java') {
        return `class Solution {
    String result;
    
    Solution(String input) {
        String numStr = input.trim();
        StringBuilder output = new StringBuilder();

        // Your logic here
        // Example:
        // int sum = 0, product = 1;
        // ...
        // output.append("Spy Number");

        this.result = output.toString().trim();
    }
}`;

      } else if (lang === 'python') {
        return `class Solution:
    def __init__(self, input_data):
        # Parse input
        num_str = input_data.strip()

        # Logic goes here
        # sum = 0
        # product = 1
        # for ch in num_str:
        #     ...

        # Output
        # self.result = "Spy Number" or "Not Spy Number"`;
      }
      else {
        return `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char* solve(char* input) {
    // Parse input
    char* numStr = strdup(input);
    numStr[strcspn(numStr, "\n")] = '\\0';

    // Logic goes here
    // int sum = 0;
    // int product = 1;
    // for (int i = 0; numStr[i] != '\\0'; i++) {
    //     ...
    // }

    // Output
    char* result = (char*)malloc(20 * sizeof(char));
    // strcpy(result, "Spy Number" or "Not Spy Number");

    free(numStr);
    return result;
}`;
      }
    }
    return currentConfig.solutionTemplate;
  };

  React.useEffect(() => {
    setSolutionCode(getTemplateForProblem(language, problemId));
    setInput(currentProblem.defaultInput);
    setOutput('');
    setVerdict('');
  }, [language, problemId]);

  const validateCode = (code) => {
    for (let { pattern, message } of currentConfig.forbiddenPatterns) {
      if (pattern.test(code)) {
        return { valid: false, message };
      }
    }
    return { valid: true };
  };

  const handleMalpracticeSubmission = async () => {
    try {
      // Immediately submit malpractice record with zeros
      await fetch(`${API_URL}/api/coding/submit-result`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          programId: 0,  // Malpractice marker
          passedCount: 0,
          passedTestCases: [],
          failedTestCases: [],
          isMalpractice: true
        })
      });
    } catch (e) {
      console.error("Malpractice submission failed:", e);
    } finally {
      // Always redirect, even if submission fails
      window.location.href = '/dashboard';
    }
  };

  const handleRun = async () => {
    const validation = validateCode(solutionCode);
    if (!validation.valid) {
      setVerdict('Validation Error');
      setOutput(validation.message);
      return;
    }

    setLoading(true);
    setOutput('');
    setVerdict('');

    try {
      const response = await fetch(`${COMPILER_URL}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: solutionCode, input, language })
      });

      const result = await response.json();

      if (result.verdict === 'OK') {
        setOutput(result.output);
        setVerdict('Success');
      } else {
        setOutput(result.error || 'An error occurred');
        setVerdict(result.verdict);
      }
    } catch (error) {
      setOutput('Failed to connect to server');
      setVerdict('Connection Error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (forced = false) => {
    if (!forced) {
      const validation = validateCode(solutionCode);
      if (!validation.valid) {
        setVerdict('Validation Error');
        setOutput(validation.message);
        return;
      }
    }

    setLoading(true);
    setOutput(forced ? '⛔ MALPRACTICE DETECTED. AUTO SUBMITTING...\n' : 'Running test cases...\n\n');
    setVerdict('');

    const testCases = currentProblem.testCases;

    try {
      let passedDetails = [];
      let failedDetails = [];
      let outputText = '';
      let passedCount = 0;
      let failedCount = 0;

      for (let i = 0; i < testCases.length; i++) {
        const testCase = testCases[i];

        outputText += `Test Case ${i + 1}: `;
        setOutput(outputText + 'Running...\n');

        const response = await fetch(`${COMPILER_URL}/run`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: solutionCode, input: testCase.input, language })
        });

        const result = await response.json();

        if (result.verdict !== 'OK') {
          outputText += `❌ ${result.verdict}\n`;
          if (result.error) outputText += `Error: ${result.error}\n`;
          outputText += `Input: ${testCase.input}\n\n`;
          failedCount++;

          failedDetails.push({
            input: testCase.input,
            expected: testCase.expected,
            actual: result.output || result.error,
            verdict: result.verdict
          });

        } else {
          const normalizedOutput = result.output.trim();
          const normalizedExpected = testCase.expected.trim();

          if (normalizedOutput === normalizedExpected) {
            outputText += `✅ Passed\n`;
            passedCount++;

            passedDetails.push({
              input: testCase.input,
              expected: testCase.expected,
              actual: normalizedOutput
            });

          } else {
            outputText += `❌ Wrong Answer\n`;
            outputText += `Input:\n${testCase.input}\n`;
            outputText += `Expected Output:\n${normalizedExpected}\n`;
            outputText += `Your Output:\n${normalizedOutput}\n\n`;
            failedCount++;

            failedDetails.push({
              input: testCase.input,
              expected: testCase.expected,
              actual: normalizedOutput,
              verdict: 'Wrong Answer'
            });
          }
        }
        setOutput(outputText);
      }

      outputText += `\n${'='.repeat(50)}\n`;
      outputText += `Summary: ${passedCount}/${testCases.length} test cases passed\n`;
      outputText += `${'='.repeat(50)}\n`;

      if (passedCount === testCases.length) {
        outputText += '\n🎉 All test cases passed!';
        setVerdict('Accepted');
      } else {
        outputText += `\n❌ ${failedCount} test case(s) failed`;
        setVerdict('Wrong Answer');
      }

      setOutput(outputText);

      // Save result to backend
      try {
        await fetch(`${API_URL}/api/coding/submit-result`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            // Assuming token is available in context or localStorage
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({
            programId: problemId,
            passedCount,
            passedTestCases: passedDetails,
            failedTestCases: failedDetails
          })
        });
      } catch (e) {
        console.error("Failed to save result", e);
      }

    } catch (error) {
      setOutput('Failed to connect to server: ' + error.message);
      setVerdict('Connection Error');
    } finally {
      setLoading(false);
    }
  };

  const handlePrev = () => {
    if (problemId > 1) {
      setProblemId(prev => prev - 1);
      setActiveTab('run');
    }
  };

  const handleNext = () => {
    if (problemId < 5) {
      setProblemId(prev => prev + 1);
      setActiveTab('run');
    }
  };

  const getVerdictClass = () => {
    if (!verdict) return '';
    if (verdict === 'Accepted' || verdict === 'Success') return 'verdict-success';
    if (verdict === 'Wrong Answer') return 'verdict-wrong';
    return 'verdict-error';
  };

  return (
    <div className="leetcode-container">
      {/* Camera Preview */}
      <div className="camera-preview" hidden style={{
        position: 'fixed',
        top: '20px',
        right: '20px',
        width: '200px',
        height: '150px',
        borderRadius: '10px',
        overflow: 'hidden',
        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
        zIndex: 9998,
        border: '3px solid #4CAF50'
      }}>
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover'
          }}
        />
        <div style={{
          position: 'absolute',
          bottom: '5px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(76, 175, 80, 0.9)',
          color: 'white',
          padding: '3px 10px',
          borderRadius: '12px',
          fontSize: '11px',
          fontWeight: 'bold'
        }}>
          📹 Recording
        </div>
      </div>

      {/* Fullscreen Enforcer Overlay */}
      {!isFullscreen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.95)',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          textAlign: 'center'
        }}>
          <h1 className="text-2xl font-bold mb-4">⚠️ Exam Paused</h1>
          <p className="mb-6">You must be in Fullscreen mode to continue the exam.</p>
          <button
            onClick={() => document.documentElement.requestFullscreen()}
            className="btn-submit"
            style={{ padding: '15px 30px', fontSize: '1.2em' }}
          >
            Enter Fullscreen
          </button>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="top-navbar">
        <div className="navbar-left">
          <div className="logo">
            <span className="logo-icon">{'</>'}</span>
            <span className="logo-text">CodeCompiler</span>
          </div>
        </div>
        <div className="navbar-center">
          <div className="problem-dropdown">
            <select
              value={problemId}
              onChange={(e) => setProblemId(Number(e.target.value))}
              className="problem-select"
            >
              <option value={1}>1. Triangle Pattern</option>
              <option value={2}>2. Spy Number</option>
              <option value={3}>3. Reverse Words</option>
              <option value={4}>4. Anagrams</option>
              <option value={5}>5. Median of Arrays</option>
            </select>
          </div>
        </div>
        <div className="navbar-right">
          <div className="action-buttons-right" style={{ gap: '0.5rem', display: 'flex', alignItems: 'center' }}>
            {problemId > 1 && (
              <button
                className="btn-secondary"
                onClick={handlePrev}
                disabled={loading}
                style={{ padding: '0.5rem 1rem' }}
              >
                &larr; Prev
              </button>
            )}
            {problemId < 5 && (
              <button
                className="btn-secondary"
                onClick={handleNext}
                disabled={loading}
                style={{ padding: '0.5rem 1rem' }}
              >
                Next &rarr;
              </button>
            )}
            <button
              className="btn-run"
              onClick={handleRun}
              disabled={loading}
              style={{ padding: '0.5rem 1.25rem' }}
            >
              {loading && activeTab === 'run' ? 'Running...' : 'Run'}
            </button>
            <button
              className="btn-submit"
              onClick={() => handleSubmit()}
              disabled={loading}
              style={{ padding: '0.5rem 1.25rem' }}
            >
              {loading && activeTab === 'submit' ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Split Layout */}
      <div className="split-container">
        {/* Left Panel - Problem Description */}
        <div className="left-panel">
          <div className="panel-content">
            <div className="problem-header">
              <h1 className="problem-title">
                {problemId}. {currentProblem.title}
              </h1>
              <div className="difficulty-badge">Medium</div>
            </div>

            <div className="problem-description">
              <p>{currentProblem.description}</p>
            </div>

            <div className="example-section">
              <h3>Example:</h3>
              <div className="example-box">
                <div className="example-item">
                  <strong>Input:</strong>
                  <pre>{currentProblem.example.input}</pre>
                </div>
                <div className="example-item">
                  <strong>Output:</strong>
                  <pre>{currentProblem.example.output}</pre>
                </div>
              </div>
            </div>

            <div className="constraints-section">
              <h3>Constraints:</h3>
              <ul>
                {currentConfig.instructions.map((instruction, idx) => (
                  <li key={idx}>{instruction}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right Panel - Code Editor */}
        <div className="right-panel">
          <div className="editor-header">
            <div className="language-selector">
              {['java', 'python', 'c'].map((lang) => (
                <button
                  key={lang}
                  className={`lang-tab ${language === lang ? 'active' : ''}`}
                  onClick={() => setLanguage(lang)}
                >
                  {languageConfig[lang].icon} {languageConfig[lang].name}
                </button>
              ))}
            </div>
            <button
              className="btn-secondary"
              style={{ marginLeft: 'auto', marginRight: '1rem', padding: '0.3rem 0.8rem', fontSize: '0.8rem' }}
              onClick={() => {
                setSolutionCode(getTemplateForProblem(language, problemId));
                setOutput('');
                setVerdict('');
              }}
            >
              Reset Code
            </button>
          </div>

          <div className="code-editor-container">
            <textarea
              className="code-editor"
              value={solutionCode}
              onChange={(e) => setSolutionCode(e.target.value)}
              spellCheck="false"
              placeholder="Write your code here..."
            />
          </div>

          <div className="console-section">
            <div className="console-tabs">
              <button
                className={`console-tab ${activeTab === 'run' ? 'active' : ''}`}
                onClick={() => setActiveTab('run')}
              >
                Testcase
              </button>
              <button
                className={`console-tab ${activeTab === 'submit' ? 'active' : ''}`}
                onClick={() => setActiveTab('submit')}
              >
                Test Result
              </button>
            </div>

            <div className="console-content">
              {activeTab === 'run' && (
                <div className="testcase-input">
                  <label>Input:</label>
                  <textarea
                    className="input-textarea"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Enter input..."
                  />
                </div>
              )}

              {verdict && (
                <div className={`verdict-badge ${getVerdictClass()}`}>
                  {verdict}
                </div>
              )}

              {output && (
                <div className="output-display">
                  <label>Output:</label>
                  <pre className="output-pre">{output}</pre>
                </div>
              )}
            </div>
          </div>


        </div>
      </div>
    </div>
  );
};

export default CodingExam;