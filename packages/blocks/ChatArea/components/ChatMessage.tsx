// Copyright (c) 2026 Raj
// See LICENSE for details.


import React from 'react';
import { Markdown } from '@pierre/words/react';
import { createHighlightsPlugin } from "@pierre/words/highlights";
import { oneDarkPro, pierreLight } from "@pierre/highlights/themes";
import { Sparkles, Copy, Check, RotateCcw, ThumbsUp, ThumbsDown } from 'lucide-react';
import { ThinkingOrb } from 'thinking-orbs';
import { AITextLoading } from '@velocity/ui';
import '@pierre/words/styles.css';
import "./velocity-markdown.css";

const highlightsPlugin = createHighlightsPlugin({
    themes: { light: pierreLight, dark: oneDarkPro },
});

interface IChatMessagePrope {
    _chatId: string;
    isStreaming?: boolean;
}

export type chatProcessState = 'THINKING' | 'SEARCHING' | 'FETCHING' | 'IDEAL' | (string & {});


function ChatMessage(chatMessagePrope: IChatMessagePrope) {
    const [copied, setCopied] = React.useState(false);
    const [chatStream, setChatChatStream] = React.useState<string>("");
    const [state, setState] = React.useState<chatProcessState>('IDEAL');

    const stateChanger = () => {
        const states = ['searching...', 'thinking...', 'cooking...', 'see...']
        setState(states[Math.floor(Math.random() * states.length)])
    }

    React.useEffect(() => {
        const int = setInterval(() => stateChanger(), 3000);
        return () => {
            clearInterval(int);
        }
    }, [])


    const handleCopy = () => {
        navigator.clipboard.writeText(SAMPLE_AI_RESPONSE);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex flex-col gap-3">
            <div className='flex items-center gap-4'>
                <ThinkingOrb state='solving' size={20} theme='dark' className='!text-black' />
                <AITextLoading text={state} className='!text-black/70 text-[8pt] font-semibold' />
            </div>

            <div className="flex-1 min-w-0 space-y-2">
                <div className="velocity-prose">
                    <Markdown
                        isAnimating={false}
                        caret="circle"
                        animated
                        math
                        plugins={{ code: highlightsPlugin }}
                    >
                        {SAMPLE_AI_RESPONSE}
                    </Markdown>
                </div>

                {SAMPLE_AI_RESPONSE.length > 0 && (
                    <div className="flex items-center gap-1 pt-1 text-zinc-400">
                        <button
                            onClick={handleCopy}
                            title="Copy response"
                            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                        >
                            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                        </button>
                        {1 && (
                            <button
                                title="Regenerate"
                                className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                            >
                                <RotateCcw className="h-4 w-4" />
                            </button>
                        )}
                        <button
                            title="Good response"
                            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                        >
                            <ThumbsUp className="h-4 w-4" />
                        </button>
                        <button
                            title="Bad response"
                            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                        >
                            <ThumbsDown className="h-4 w-4" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default ChatMessage;

export const SAMPLE_AI_RESPONSE = `# Streaming Markdown Test

Here is a quick overview of how **@pierre/words** handles *streaming tokens* and \`inline code\` while text is still arriving.

## Key Features
* **Auto-closing syntax:** Unfinished **bold**, *italic*, or \`code\` tags won't break mid-stream.
* **Math support:** Inline equations like $E = mc^2$ and block formulas render cleanly.
* **Tables & Code:** Structured elements parse progressively.

$$
\\int_{0}^{\\infty} e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}
$$

### Comparison Table

| Feature | Static Mode | Streaming Mode |
| :--- | :--- | :--- |
| Unclosed tags | Standard Markdown | Auto-completed |
| Caret indicator | Hidden | \`block\` or \`circle\` |
| Token animation | Disabled | Smooth fade-in |

### Sample Code Block

\`\`\`typescript
async function* streamResponse(text: string) {
  const tokens = text.split(/(?=\\s)/);
  for (const token of tokens) {
    await new Promise((r) => setTimeout(r, 30));
    yield token;
  }
}
\`\`\`

> **Tip:** Pass \`isAnimating={true}\` while chunks are arriving, then switch it to \`false\` once the stream finishes to remove the caret.
`;
