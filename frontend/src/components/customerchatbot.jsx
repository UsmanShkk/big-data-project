"use client"

import { useState, useRef, useEffect } from "react"
import { Send, Bot, User, Loader2, Square } from 'lucide-react'
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

const MealChatbot = () => {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [streamingMessage, setStreamingMessage] = useState("")
  const [isStreaming, setIsStreaming] = useState(false)
  const [canStop, setCanStop] = useState(false)
  const messagesEndRef = useRef(null)
  const abortControllerRef = useRef(null)
  const typewriterTimerRef = useRef(null)

  const API_ENDPOINT = "http://localhost:8001/chat"

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }     

  useEffect(() => {
    scrollToBottom()
  }, [messages, streamingMessage])

// Function to process message content and replace Meal ID with clickable link
 // Function to process message content and replace Meal ID with clickable link
//  useEffect(() => {
//     const savedMessages = sessionStorage.getItem('chatMessages');
//     if (savedMessages) {
//       setMessages(JSON.parse(savedMessages));
//     }
//   }, []);

//   // Save messages to sessionStorage whenever messages change
//   useEffect(() => {
//     if (messages.length > 0) {
//       sessionStorage.setItem('chatMessages', JSON.stringify(messages));
//     }
//   }, [messages]);

  const stopGeneration = () => {
    // Cancel the fetch request if it's in progress
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    // Cancel the typewriter effect if it's running
    if (typewriterTimerRef.current) {
      clearInterval(typewriterTimerRef.current)
      typewriterTimerRef.current = null
    }

    // Reset all states
    setIsLoading(false)
    setIsStreaming(false)
    setCanStop(false)

    // If there's a partial streaming message, add it to messages
    if (streamingMessage) {
      const botMessage = { role: "assistant", content: streamingMessage + " [Generation stopped]" }
      setMessages((prev) => [...prev, botMessage])
      setStreamingMessage("")
    }
  }

  const typewriterEffect = (text, callback) => {
    setIsStreaming(true)
    setStreamingMessage("")
    let index = 0

    typewriterTimerRef.current = setInterval(() => {
      if (index < text.length) {
        setStreamingMessage((prev) => prev + text.charAt(index))
        index++
      } else {
        clearInterval(typewriterTimerRef.current)
        typewriterTimerRef.current = null
        setIsStreaming(false)
        setCanStop(false) // Stop button no longer needed
        callback()
      }
    }, 20)
  }

  const sendMessage = async () => {
    if (!input.trim()) return
  
    const userMessage = { role: "user", content: input }
    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)
    setCanStop(true) // Enable stop button
  
    abortControllerRef.current = new AbortController()
  
    try {
      const response = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: input, // ✅ matches backend model
        }),
        signal: abortControllerRef.current.signal,
      })
  
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
  
      const data = await response.json()
      const botResponse = data.reply // ✅ matches backend response_model
  
      setIsLoading(false)
  
      typewriterEffect(botResponse, () => {
        const botMessage = { role: "assistant", content: botResponse }
        setMessages((prev) => [...prev, botMessage])
        setStreamingMessage("")
      })
    } catch (error) {
      setIsLoading(false)
      setCanStop(false)
  
      if (error.name === "AbortError") {
        console.log("Request was aborted")
        return
      }
    }
  }
  

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }
  const processMessageContent = (content) => {
    return content.replace(/Meal ID:\s*([a-zA-Z0-9]+)/g, '[Click here to see this meal](/meal/$1)');
  };

  return (
    <div className="min-h-screen relative">
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage:
            'url("https://images.unsplash.com/photo-1504674900247-0877df9cc836?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80")',
        }}
      />
      <div className="fixed inset-0 bg-black/20" />

      {/* Header */}
      <header className="relative bg-white/95 backdrop-blur-sm shadow-sm border-b border-orange-200">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center space-x-4">
            <div className="bg-gradient-to-r from-orange-500 to-red-500 p-3 rounded-full">
              <Bot className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Meal Chatbot</h1>
              <p className="text-gray-600">Your AI-powered meal planning assistant</p>
            </div>
          </div>
        </div>
      </header>

      {/* Chat Messages */}
      <main className="relative max-w-4xl mx-auto px-4 py-6 pb-32">
        <div className="space-y-6">
          {messages.map((message, index) => (
            <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`flex items-start space-x-3 max-w-[85%] ${
                  message.role === "user" ? "flex-row-reverse space-x-reverse" : ""
                }`}
              >
                <div
                  className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                    message.role === "user"
                      ? "bg-gradient-to-r from-blue-500 to-purple-500"
                      : "bg-gradient-to-r from-orange-500 to-red-500"
                  }`}
                >
                  {message.role === "user" ? (
                    <User className="w-5 h-5 text-white" />
                  ) : (
                    <Bot className="w-5 h-5 text-white" />
                  )}
                </div>
                <div
                  className={`rounded-2xl px-4 py-3 ${
                    message.role === "user"
                      ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white"
                      : "bg-white/95 backdrop-blur-sm border border-orange-200 shadow-sm"
                  }`}
                >
                  {message.role === "assistant" ? (
                    <div className="prose prose-sm max-w-none">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h2: ({ children }) => (
                            <h2 className="text-lg font-bold text-orange-800 mt-4 mb-3 border-b border-orange-200 pb-1">
                              {children}
                            </h2>
                          ),
                          h3: ({ children }) => (
                            <h3 className="text-md font-semibold text-orange-700 mt-3 mb-2">{children}</h3>
                          ),
                          ul: ({ children }) => (
                            <ul className="list-disc list-inside space-y-1 my-3 text-gray-700">{children}</ul>
                          ),
                          ol: ({ children }) => (
                            <ol className="list-decimal list-inside space-y-1 my-3 text-gray-700">{children}</ol>
                          ),
                          li: ({ children }) => <li className="text-gray-700">{children}</li>,
                          table: ({ children }) => (
                            <div className="overflow-x-auto my-4">
                              <table className="w-full border-collapse border-2 border-orange-300 rounded-lg overflow-hidden">
                                {children}
                              </table>
                            </div>
                          ),
                          thead: ({ children }) => (
                            <thead className="bg-gradient-to-r from-orange-100 to-red-100">{children}</thead>
                          ),
                          th: ({ children }) => (
                            <th className="border border-orange-200 px-4 py-3 text-left font-semibold text-orange-800">
                              {children}
                            </th>
                          ),
                          td: ({ children }) => (
                            <td className="border border-orange-200 px-4 py-2 text-gray-700">{children}</td>
                          ),
                          a: ({ href, children }) => (
                            <a 
                              href={href} 
                              className="text-orange-600 hover:text-orange-800 underline font-medium"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {children}
                            </a>),
                          p: ({ children }) => <p className="my-2 text-gray-700 leading-relaxed">{children}</p>,
                          em: ({ children }) => <em className="text-orange-600 font-medium not-italic">{children}</em>,
                          strong: ({ children }) => <strong className="font-bold text-gray-800">{children}</strong>,
                        }}
                      >
                     {processMessageContent(message.content)}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Streaming Message */}
          {streamingMessage && (
            <div className="flex justify-start">
              <div className="flex items-start space-x-3 max-w-[85%]">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-r from-orange-500 to-red-500 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="bg-white/95 backdrop-blur-sm border border-orange-200 shadow-sm rounded-2xl px-4 py-3">
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        h2: ({ children }) => (
                          <h2 className="text-lg font-bold text-orange-800 mt-4 mb-3 border-b border-orange-200 pb-1">
                            {children}
                          </h2>
                        ),
                        table: ({ children }) => (
                          <div className="overflow-x-auto my-4">
                            <table className="w-full border-collapse border-2 border-orange-300 rounded-lg overflow-hidden">
                              {children}
                            </table>
                          </div>
                        ),
                        th: ({ children }) => (
                          <th className="border border-orange-200 px-4 py-3 text-left font-semibold text-orange-800 bg-gradient-to-r from-orange-100 to-red-100">
                            {children}
                          </th>
                        ),
                        td: ({ children }) => (
                          <td className="border border-orange-200 px-4 py-2 text-gray-700">{children}</td>
                        ),
                        a: ({ href, children }) => (
                            <a 
                              href={href} 
                              className="text-orange-600 hover:text-orange-800 underline font-medium"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {children}
                            </a>),
                      }}
                    >
                      {processMessageContent(streamingMessage)}
                    </ReactMarkdown>
                    <span className="inline-block w-2 h-5 bg-orange-500 animate-pulse ml-1"></span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Loading indicator */}
          {isLoading && !streamingMessage && (
            <div className="flex justify-start">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-r from-orange-500 to-red-500 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="bg-white/95 backdrop-blur-sm border border-orange-200 shadow-sm rounded-2xl px-4 py-3">
                  <div className="flex items-center space-x-2">
                    <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
                    <span className="text-gray-600">Creating your meal plan...</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        <div ref={messagesEndRef} />
      </main>

      {/* Input Form */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/85  backdrop-blur-sm border-t border-orange-200 shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-2">
          <div className="flex space-x-2">
            <div className="flex-1">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask for a meal plan, dietary preferences, or cooking suggestions..."
                className="w-full px-4 py-3 border border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-transparent resize-none transition-all"
                rows={2}
                disabled={isLoading}
              />
            </div>
            {canStop ? (
              <button
                onClick={stopGeneration}
                className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:from-red-600 hover:to-red-700 focus:ring-2 focus:ring-red-400 focus:ring-offset-2 transition-all transform hover:scale-105"
                title="Stop generation"
              >
                <Square className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={sendMessage}
                disabled={!input.trim() || isLoading}
                className="px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:from-orange-600 hover:to-red-600 focus:ring-2 focus:ring-orange-400 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105"
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            )}
          </div>
          {/* <CHANGE> Removed the suggestion text that was taking up space */}
        </div>
      </div>
    </div>
  )
}

export default MealChatbot
