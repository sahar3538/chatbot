/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Chat } from '@google/genai';
import { marked } from 'marked';

// Helper function to display messages in the chat container
async function displayMessage(
  message: string,
  sender: 'user' | 'model',
  container: HTMLElement,
  isStreaming = false
): Promise<HTMLElement> {
  const messageDiv = document.createElement('div');
  messageDiv.classList.add('message', `${sender}-message`);
  if (isStreaming) {
    messageDiv.classList.add('streaming');
  }
  // Use marked to parse markdown content
  messageDiv.innerHTML = await marked.parse(message);
  container.appendChild(messageDiv);
  // Scroll to the bottom of the container
  container.scrollTop = container.scrollHeight;
  return messageDiv;
}

async function main() {
  const chatContainer = document.getElementById('chat-container');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input') as HTMLTextAreaElement;
  const sendButton = chatForm.querySelector('button');

  if (!chatContainer || !chatForm || !chatInput || !sendButton) {
    console.error('Required HTML elements not found.');
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const chat: Chat = ai.chats.create({ model: 'gemini-2.5-flash' });

    chatForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const userMessage = chatInput.value.trim();

      if (!userMessage) {
        return;
      }

      // Display user's message
      await displayMessage(userMessage, 'user', chatContainer);

      // Clear input and disable form
      chatInput.value = '';
      chatInput.disabled = true;
      sendButton.disabled = true;

      // Display streaming model response
      let responseText = '';
      const modelMessageDiv = await displayMessage('', 'model', chatContainer, true);

      try {
        const responseStream = await chat.sendMessageStream({ message: userMessage });

        for await (const chunk of responseStream) {
          responseText += chunk.text;
          modelMessageDiv.innerHTML = await marked.parse(responseText);
          // Keep scrolling to the bottom
          chatContainer.scrollTop = chatContainer.scrollHeight;
        }

        modelMessageDiv.classList.remove('streaming');
      } catch (error) {
        console.error('Error sending message:', error);
        modelMessageDiv.innerHTML = await marked.parse('**Error:** Sorry, I encountered an error. Please try again.');
        modelMessageDiv.classList.remove('streaming');
      } finally {
        // Re-enable form
        chatInput.disabled = false;
        sendButton.disabled = false;
        chatInput.focus();
      }
    });
  } catch (error) {
    console.error('Failed to initialize the chat:', error);
    await displayMessage(
      '**Error:** Could not initialize the AI. Please check the API key and configuration.',
      'model',
      chatContainer
    );
  }
}

main();
