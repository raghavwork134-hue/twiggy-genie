// import{useEffect,useRef,useState}from'react';import{Bot,ChefHat,Send,ShoppingBag,Utensils,Activity,KeyRound,Trash2,CheckCircle2,LoaderCircle}from'lucide-react';
// type Message={role:'user'|'assistant';content:string};type ToolEvent={name:string;args?:unknown;result?:unknown;status:'running'|'done'};
// const API=import.meta.env.VITE_AGENT_API_URL||'http://localhost:4200';
// export default function App(){const[token,setToken]=useState(localStorage.getItem('twiggy_token')||'');const[input,setInput]=useState('');const[messages,setMessages]=useState<Message[]>([{role:'assistant',content:'Hi! I’m Twiggy Genie. Tell me what you feel like eating, your budget, or a restaurant you want to explore. I’ll check your food preferences before adding anything to your cart.'}]);const[tools,setTools]=useState<ToolEvent[]>([]);const[expandedTool,setExpandedTool]=useState<number|null>(null);const[busy,setBusy]=useState(false);const[error,setError]=useState('');const[cart,setCart]=useState<any>(null);const[showToken,setShowToken]=useState(!localStorage.getItem('twiggy_token'));const bottom=useRef<HTMLDivElement>(null);
// useEffect(()=>{bottom.current?.scrollIntoView({behavior:'smooth'});},[messages,tools]);
// async function refreshCart(){if(!token)return;try{const r=await fetch((import.meta.env.VITE_COMMERCE_API_URL||'http://localhost:4000')+'/api/cart',{headers:{Authorization:`Bearer ${token}`}});if(r.ok)setCart(await r.json());}catch{}}
// useEffect(()=>{void refreshCart()},[token]);
// function saveToken(){localStorage.setItem('twiggy_token',token.trim());setToken(token.trim());setShowToken(false);setError('');}
// async function send(){const text=input.trim();if(!text||busy)return;if(!token){setShowToken(true);return;}const next=[...messages,{role:'user' as const,content:text}];setMessages(next);setInput('');setBusy(true);setError('');let assistant='';setMessages([...next,{role:'assistant',content:''}]);try{const response=await fetch(`${API}/api/chat`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({messages:next})});if(!response.ok){const d=await response.json().catch(()=>({}));throw new Error(d.error||`Agent request failed (${response.status})`);}const reader=response.body!.getReader();const decoder=new TextDecoder();let buffer='';while(true){const{value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const parts=buffer.split('\n\n');buffer=parts.pop()||'';for(const part of parts){const event=part.match(/^event: (.+)$/m)?.[1];const data=part.match(/^data: (.+)$/m)?.[1];if(!event||!data)continue;const payload=JSON.parse(data);if(event==='delta'){assistant+=payload.text;setMessages([...next,{role:'assistant',content:assistant}]);}if(event==='tool_start')setTools(old=>[...old,{name:payload.name,args:payload.args,status:'running'}]);if(event==='tool_result'){setTools(old=>{const copy=[...old];const index=copy.map(x=>x.name).lastIndexOf(payload.name);if(index>=0)copy[index]={...copy[index],result:payload.result,status:'done'};return copy;});void refreshCart();}if(event==='error')throw new Error(payload.error);}}void refreshCart();}catch(e){const msg=e instanceof Error?e.message:'Something went wrong';setError(msg);setMessages(old=>[...old,{role:'assistant',content:`I couldn't complete that request: ${msg}`}]);}finally{setBusy(false);}}
// return <div className="shell"><header><div className="brand"><div className="logo"><ChefHat size={23}/></div><div><b>Twiggy Genie</b><small>Food, by conversation</small></div></div><button className="tokenbtn" onClick={()=>setShowToken(true)}><KeyRound size={15}/>{token?'Session connected':'Connect session'}</button></header><main><section className="intro"><div className="eyebrow"><span/> MCP-POWERED FOOD ASSISTANT</div><h1>Your cravings,<br/><em>handled naturally.</em></h1><p>Find restaurants, explore menus and build an order through a conversation. You stay in control before anything is placed.</p></section><div className="workspace"><section className="chat panel"><div className="panelhead"><div><Bot size={18}/><b>Genie chat</b></div><span className="live"><i/> Online</span></div><div className="conversation">{messages.map((m,i)=><div className={`message ${m.role}`} key={i}><div className="avatar">{m.role==='assistant'?<Bot size={16}/>:<span>YOU</span>}</div><div className="bubble">{m.content||<span className="typing"><i/><i/><i/></span>}</div></div>)}{error&&<div className="error">{error}</div>}<div ref={bottom}/></div><div className="suggestions"><button onClick={()=>setInput('Find highly rated vegetarian restaurants near me in Delhi')}>Veg restaurants</button><button onClick={()=>setInput('Show me something spicy under ₹300')}>Spicy under ₹300</button><button onClick={()=>setInput('What is in my cart?')}>View my cart</button></div><form className="composer" onSubmit={e=>{e.preventDefault();void send()}}><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Tell Genie what you're craving…" disabled={busy}/><button disabled={busy||!input.trim()} aria-label="Send"><Send size={17}/></button></form><small className="disclaimer">Genie will always show you an order preview and wait for your confirmation.</small></section><aside className="side"><section className="panel cart"><div className="panelhead"><div><ShoppingBag size={18}/><b>Your cart</b></div><span className="count">{cart?.items?.length||0} items</span></div>{cart?.items?.length? <><div className="cartitems">{cart.items.map((item:any)=><div className="cartitem" key={item.dish_id}><div><b>{item.name}</b><small>{item.quantity} × ₹{Number(item.unit_price).toFixed(0)}</small></div><strong>₹{(Number(item.unit_price)*item.quantity).toFixed(0)}</strong></div>)}</div><div className="total"><span>Subtotal</span><b>₹{Number(cart.subtotal||0).toFixed(0)}</b></div></>:<div className="empty"><ShoppingBag size={25}/><b>Your cart is empty</b><span>Ask Genie to find something delicious.</span></div>}</section><section className="panel trace"><div className="panelhead"><div><Activity size={18}/><b>Tool activity</b></div><span className="count">{tools.length} calls</span></div>{tools.length ? tools.slice(-8).map((t, i) => {
//   const actualIndex = tools.length - Math.min(tools.length, 8) + i;
//   const isExpanded = expandedTool === actualIndex;

//   return (
//     <div className="tool-entry" key={actualIndex}>
//       <button
//         type="button"
//         className="toolrow"
//         onClick={() =>
//           setExpandedTool(isExpanded ? null : actualIndex)
//         }
//         aria-expanded={isExpanded}
//       >
//         <span className={t.status === 'done' ? 'toolok' : 'toolwait'}>
//           {t.status === 'done'
//             ? <CheckCircle2 size={15}/>
//             : <LoaderCircle size={15} className="spin"/>}
//         </span>

//         <div className="tool-info">
//           <b>{t.name}</b>
//           <small>{t.status === 'done' ? 'Completed' : 'Running'}</small>
//         </div>

//         <span className="tool-chevron">
//           {isExpanded ? '−' : '+'}
//         </span>
//       </button>

//       {isExpanded && (
//         <div className="tool-details">
//           <b>Input arguments</b>
//           <pre>{JSON.stringify(t.args ?? {}, null, 2)}</pre>

//           <b>Tool result</b>
//           <pre>
//             {t.result !== undefined
//               ? JSON.stringify(t.result, null, 2)
//               : 'Waiting for result...'}
//           </pre>
//         </div>
//       )}
//     </div>
//   );
// }) : (
//   <div className="traceempty">
//     <Utensils size={21}/>
//     <span>Tool calls will appear here as Genie works.</span>
//   </div>
// )}</section><div className="safety"><CheckCircle2 size={16}/><span><b>Your safety comes first.</b> Diet, allergen and order-confirmation checks are enforced by the backend.</span></div></aside></div></main><footer>TWIGGY GENIE <span>·</span> BUILD EDITION</footer>{showToken&&<div className="modalback"><div className="modal"><div className="modalicon"><KeyRound/></div><h2>Connect your session</h2><p>Paste a bearer token from your Twiggy Commerce API login or evaluation-token endpoint.</p><input value={token} onChange={e=>setToken(e.target.value)} placeholder="Bearer token (without the word Bearer)"/><div className="modalactions"><button className="secondary" onClick={()=>setShowToken(false)}>Close</button><button className="primary" onClick={saveToken} disabled={!token.trim()}>Connect</button></div><small>Your token is stored in this browser's local storage and sent only to your configured Twiggy services.</small></div></div>}</div>}



import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import {
  Bot,
  ChefHat,
  Send,
  ShoppingBag,
  Utensils,
  Activity,
  KeyRound,
  CheckCircle2,
  LoaderCircle,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
} from 'lucide-react';

type Message = {
  role: 'user' | 'assistant';
  content: string;
};

type ToolEvent = {
  name: string;
  args?: unknown;
  result?: unknown;
  status: 'running' | 'done';
};

const API =
  import.meta.env.VITE_AGENT_API_URL || 'http://localhost:4200';

export default function App() {
  const [token, setToken] = useState(
    localStorage.getItem('twiggy_token') || ''
  );

  const [input, setInput] = useState('');

  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const recognitionRef = useRef<any>(null);

  const hour = new Date().getHours();

  const contextualSuggestion =
    hour >= 6 && hour < 11
      ? {
          title: 'Good morning! Breakfast time 🍳',
          description: 'Explore some breakfast options to start your day.',
          prompt: 'Suggest some breakfast options based on my food preferences and allergies.',
        }
      : hour >= 11 && hour < 15
        ? {
            title: 'It is lunchtime! 🍽️',
            description: 'Find something delicious for your lunch.',
            prompt: 'Suggest some lunch options based on my food preferences and allergies.',
          }
        : hour >= 15 && hour < 18
          ? {
              title: 'Afternoon cravings? ☕',
              description: 'Explore some snacks for your afternoon break.',
              prompt: 'Suggest some afternoon snacks based on my food preferences and allergies.',
            }
          : hour >= 18 && hour < 22
            ? {
                title: 'Dinner time! 🌙',
                description: 'Discover something delicious for dinner.',
                prompt: 'Suggest some dinner options based on my food preferences and allergies.',
              }
            : {
                title: 'Late-night cravings? 🌃',
                description: 'Looking for a light late-night bite?',
                prompt: 'Suggest some light late-night food options based on my food preferences and allergies.',
              };

  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Hi! I’m Twiggy Genie. Tell me what you feel like eating, your budget, or a restaurant you want to explore. I’ll check your food preferences before adding anything to your cart.',
    },
  ]);

  const [tools, setTools] = useState<ToolEvent[]>([]);
  const [expandedTool, setExpandedTool] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [cart, setCart] = useState<any>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressError, setAddressError] = useState('');
  const [addressSaved, setAddressSaved] = useState(false);

  const [showToken, setShowToken] = useState(
    !localStorage.getItem('twiggy_token')
  );

  const conversationRef = useRef<HTMLDivElement>(null);
  const shouldAutoScroll = useRef(true);

  // Scroll only the conversation container.
  // Tool activity updates do not trigger this effect.
  useEffect(() => {
    const container = conversationRef.current;

    if (!container || !shouldAutoScroll.current) return;

    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'auto',
    });
  }, [messages]);

  // Preserve the user's reading position when scrolling upward.
  function handleConversationScroll() {
    const container = conversationRef.current;
    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight -
      container.scrollTop -
      container.clientHeight;

    shouldAutoScroll.current = distanceFromBottom < 100;
  }

  async function refreshCart() {
    if (!token) return;

    try {
      const response = await fetch(
        (import.meta.env.VITE_COMMERCE_API_URL ||
          'http://localhost:4000') + '/api/cart',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        setCart(await response.json());
      }
    } catch {
      // Cart refresh failures should not interrupt chat.
    }
  }

  async function saveDeliveryAddress() {
  const address = deliveryAddress.trim();

  if (address.length < 5) {
    setAddressError('Please enter a valid delivery address (at least 5 characters).');
    return;
  }

  if (!token) {
    setShowToken(true);
    return;
  }

  setSavingAddress(true);
  setAddressError('');

  try {
    const response = await fetch(
      (import.meta.env.VITE_COMMERCE_API_URL ||
        'http://localhost:4000') + '/api/eval/me',
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          address_line: address,
        }),
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.error || `Could not save address (${response.status})`
      );
    }

    setShowAddressForm(false);
    setDeliveryAddress('');
    setAddressSaved(true);
    setError('');
  } catch (e) {
    setAddressError(
      e instanceof Error ? e.message : 'Could not save delivery address.'
    );
  } finally {
    setSavingAddress(false);
  }
}

  useEffect(() => {
  return () => {
    recognitionRef.current?.abort();
    window.speechSynthesis.cancel();
  };
}, []);

  function saveToken() {
    const cleanToken = token.trim();

    localStorage.setItem('twiggy_token', cleanToken);
    setToken(cleanToken);
    setShowToken(false);
    setError('');
  }
  
  function stopSpeaking() {
  window.speechSynthesis.cancel();
}

function speakAssistant(text: string) {
  if (!voiceEnabled || !text.trim()) return;

  stopSpeaking();

  // Remove Markdown formatting before speaking.
  const cleanText = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\|/g, ' ')
    .replace(/[#*_`>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanText) return;

  const utterance = new SpeechSynthesisUtterance(cleanText);

  // Hindi script gets a Hindi voice; English and Hinglish use Indian English.
  const isHindi = /[\u0900-\u097F]/.test(cleanText);
  const language = isHindi ? 'hi-IN' : 'en-IN';

  const voices = window.speechSynthesis.getVoices();

  utterance.voice =
    voices.find((voice) => voice.lang === language) ||
    voices.find((voice) => voice.lang.startsWith(isHindi ? 'hi' : 'en-IN')) ||
    null;

  utterance.lang = language;
  utterance.rate = 1;
  utterance.pitch = 1;

  window.speechSynthesis.speak(utterance);
}

function toggleVoiceInput() {
  if (isListening) {
    recognitionRef.current?.stop();
    setIsListening(false);
    return;
  }

  const browser = window as any;
  const SpeechRecognition =
    browser.SpeechRecognition || browser.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    setError('Speech recognition is not supported in this browser. Please use Chrome.');
    return;
  }

  stopSpeaking();

  const recognition = new SpeechRecognition();

  recognition.lang = 'en-IN';
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onresult = (event: any) => {
    let transcript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }

    setInput(transcript.trim());
  };

  recognition.onerror = (event: any) => {
    setError(`Microphone error: ${event.error}`);
    setIsListening(false);
  };

  recognition.onend = () => {
    setIsListening(false);
  };

  recognitionRef.current = recognition;

  try {
    recognition.start();
    setIsListening(true);
    setError('');
  } catch {
    setIsListening(false);
    setError('Could not start the microphone. Please try again.');
  }
}


  async function send(messageText?: string) {
  const text = (messageText ?? input).trim();

    if (!text || busy) return;

    if (!token) {
      setShowToken(true);
      return;
    }

    // A new user message intentionally resumes auto-scrolling.
    shouldAutoScroll.current = true;

    const next: Message[] = [
      ...messages,
      { role: 'user', content: text },
    ];

    setMessages([
      ...next,
      { role: 'assistant', content: '' },
    ]);

    setInput('');
    setBusy(true);
    setError('');

    let assistant = '';

    try {
      const response = await fetch(`${API}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ messages: next }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));

        throw new Error(
          data.error || `Agent request failed (${response.status})`
        );
      }

      if (!response.body) {
        throw new Error('The agent returned an empty response stream.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const part of parts) {
          const event = part.match(/^event: (.+)$/m)?.[1];
          const data = part.match(/^data: (.+)$/m)?.[1];

          if (!event || !data) continue;

          const payload = JSON.parse(data);

          if (event === 'delta') {
            assistant += payload.text;

            setMessages([
              ...next,
              { role: 'assistant', content: assistant },
            ]);
          }

          if (event === 'tool_start') {
            setTools((old) => [
              ...old,
              {
                name: payload.name,
                args: payload.args,
                status: 'running',
              },
            ]);
          }

          if (event === 'tool_result') {
            setTools((old) => {
              const copy = [...old];
              const index = copy
                .map((tool) => tool.name)
                .lastIndexOf(payload.name);

              if (index >= 0) {
                copy[index] = {
                  ...copy[index],
                  result: payload.result,
                  status: 'done',
                };
              }

              return copy;
            });

            void refreshCart();
          }

          if (event === 'error') {
            throw new Error(payload.error);
          }
        }
      }

      // Detect when order preview requires a delivery address.
    if (
    /no delivery address|delivery address.*(missing|required|profile)|profile.*no delivery address|please add.*address|add a delivery address/i.test(
        assistant
    )
    ) {
    setShowAddressForm(true);
    setAddressError('');
    }
      // Refresh cart after the complete assistant response.
      void refreshCart();
      // Speak only after the complete response has arrived.
      if (assistant.trim()) {
      speakAssistant(assistant);
      }
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Something went wrong';

      setError(message);

      setMessages((old) => [
        ...old,
        {
          role: 'assistant',
          content: `I couldn't complete that request: ${message}`,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shell">
      <header>
        <div className="brand">
          <div className="logo">
            <ChefHat size={23} />
          </div>

          <div>
            <b>Twiggy Genie</b>
            <small>Food, by conversation</small>
          </div>
        </div>

        <button
          className="tokenbtn"
          onClick={() => setShowToken(true)}
        >
          <KeyRound size={15} />
          {token ? 'Session connected' : 'Connect session'}
        </button>
      </header>

      <main>
        <section className="intro">
          <div className="eyebrow">
            <span />
            MCP-POWERED FOOD ASSISTANT
          </div>

          <h1>
            Your cravings,
            <br />
            <em>handled naturally.</em>
          </h1>

          <p>
            Find restaurants, explore menus and build an order through a
            conversation. You stay in control before anything is placed.
          </p>
        </section>

        <div className="workspace">
          <section className="chat panel">
            <div className="panelhead">
              <div>
                <Bot size={18} />
                <b>Genie chat</b>
              </div>

              <span className="live">
                <i /> Online
              </span>
            </div>

            <div
              className="conversation"
              ref={conversationRef}
              onScroll={handleConversationScroll}
            >
              {messages.map((message, index) => (
                <div
                  className={`message ${message.role}`}
                  key={index}
                >
                  <div className="avatar">
                    {message.role === 'assistant' ? (
                      <Bot size={16} />
                    ) : (
                      <span>YOU</span>
                    )}
                  </div>

                  <div className="bubble">
                    {message.content ? (
                      message.role === 'assistant' ? (
                        <div className="markdown">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {message.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        message.content
                      )
                    ) : (
                      <span className="typing">
                        <i />
                        <i />
                        <i />
                      </span>
                    )}
                  </div>
                </div>
              ))}

              {error && <div className="error">{error}</div>}
            </div>

            {showAddressForm && (
            <div className="address-card">
                <div className="address-heading">
                <b>Delivery address required</b>
                <span>📍</span>
                </div>

                <p>
                Add your delivery address so Twiggy Genie can calculate
                delivery charges and prepare your order preview.
                </p>

                <form
                className="address-form"
                onSubmit={(event) => {
                    event.preventDefault();
                    void saveDeliveryAddress();
                }}
                >
                <textarea
                    value={deliveryAddress}
                    onChange={(event) => {
                    setDeliveryAddress(event.target.value);
                    setAddressError('');
                    }}
                    placeholder="House / Flat, Street, Locality, City"
                    rows={3}
                    disabled={savingAddress}
                    required
                />

                {addressError && (
                    <div className="error">{addressError}</div>
                )}

                <button
                    type="submit"
                    disabled={savingAddress || deliveryAddress.trim().length < 5}
                >
                    {savingAddress ? 'Saving address...' : 'Save delivery address'}
                </button>
                </form>
            </div>
            )}

                        {addressSaved && (
              <div className="address-success">
                <div className="success-icon">
                  <CheckCircle2 size={20} />
                </div>

                <div className="success-content">
                  <b>Delivery address saved!</b>
                  <p>
                    Your address has been added to your profile.
                    You're ready to preview your order.
                  </p>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setAddressSaved(false);
                      void send(
                        'Preview my order again and show me the complete bill, including delivery charges and total.'
                      );
                    }}
                  >
                    {busy ? 'Preparing preview...' : 'Preview my order'}
                  </button>
                </div>
              </div>
            )}

            {messages.length === 1 && (
              <div className="context-card">
                <div className="context-label">A LITTLE SUGGESTION FOR YOU</div>
                <b>{contextualSuggestion.title}</b>
                <p>{contextualSuggestion.description}</p>
                <button
                  type="button"
                  onClick={() => setInput(contextualSuggestion.prompt)}
                >
                  Explore suggestions →
                </button>
              </div>
            )}

            <div className="suggestions">
              <button
                onClick={() =>
                  setInput(
                    'Find highly rated vegetarian restaurants near me in Delhi'
                  )
                }
              >
                Veg restaurants
              </button>

              <button
                onClick={() =>
                  setInput('Show me something spicy under ₹300')
                }
              >
                Spicy under ₹300
              </button>

              <button
                onClick={() => setInput('What is in my cart?')}
              >
                View my cart
              </button>
            </div>

            <form
              className="composer"
              onSubmit={(event) => {
                event.preventDefault();
                void send();
              }}
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Tell Genie what you're craving…"
                disabled={busy}
              />

              <button
                type="button"
                className={`voice-button ${isListening ? 'listening' : ''}`}
                onClick={toggleVoiceInput}
                disabled={busy}
                aria-label={isListening ? 'Stop listening' : 'Start voice input'}
                title={isListening ? 'Stop listening' : 'Speak'}
                >
                {isListening ? <MicOff size={17} /> : <Mic size={17} />}
                </button>

                <button
                type="button"
                className="voice-button speaker-button"
                onClick={() => {
                    if (voiceEnabled) {
                    stopSpeaking();
                    }
                    setVoiceEnabled(!voiceEnabled);
                }}
                aria-label={voiceEnabled ? 'Mute voice responses' : 'Enable voice responses'}
                title={voiceEnabled ? 'Mute voice responses' : 'Enable voice responses'}
                >
                {voiceEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
                </button>

              <button
                disabled={busy || !input.trim()}
                aria-label="Send"
              >
                <Send size={17} />
              </button>
            </form>

            <small className="disclaimer">
              Genie will always show you an order preview and wait for
              your confirmation.
            </small>
          </section>

          <aside className="side">
            <section className="panel cart">
              <div className="panelhead">
                <div>
                  <ShoppingBag size={18} />
                  <b>Your cart</b>
                </div>

                <span className="count">
                  {cart?.items?.length || 0} items
                </span>
              </div>

              {cart?.items?.length ? (
                <>
                  <div className="cartitems">
                    {cart.items.map((item: any) => (
                      <div
                        className="cartitem"
                        key={item.dish_id}
                      >
                        <div>
                          <b>{item.name}</b>
                          <small>
                            {item.quantity} × ₹
                            {Number(item.unit_price).toFixed(0)}
                          </small>
                        </div>

                        <strong>
                          ₹
                          {(
                            Number(item.unit_price) * item.quantity
                          ).toFixed(0)}
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div className="total">
                    <span>Subtotal</span>
                    <b>₹{Number(cart.subtotal || 0).toFixed(0)}</b>
                  </div>
                </>
              ) : (
                <div className="empty">
                  <ShoppingBag size={25} />
                  <b>Your cart is empty</b>
                  <span>Ask Genie to find something delicious.</span>
                </div>
              )}
            </section>

            <section className="panel trace">
              <div className="panelhead">
                <div>
                  <Activity size={18} />
                  <b>Tool activity</b>
                </div>

                <span className="count">{tools.length} calls</span>
              </div>

              {tools.length ? (
                tools.slice(-8).map((tool, index) => {
                  const actualIndex =
                    tools.length - Math.min(tools.length, 8) + index;

                  const isExpanded = expandedTool === actualIndex;

                  return (
                    <div className="tool-entry" key={actualIndex}>
                      <button
                        type="button"
                        className="toolrow"
                        onClick={() =>
                          setExpandedTool(
                            isExpanded ? null : actualIndex
                          )
                        }
                        aria-expanded={isExpanded}
                      >
                        <span
                          className={
                            tool.status === 'done'
                              ? 'toolok'
                              : 'toolwait'
                          }
                        >
                          {tool.status === 'done' ? (
                            <CheckCircle2 size={15} />
                          ) : (
                            <LoaderCircle
                              size={15}
                              className="spin"
                            />
                          )}
                        </span>

                        <div className="tool-info">
                          <b>{tool.name}</b>
                          <small>
                            {tool.status === 'done'
                              ? 'Completed'
                              : 'Running'}
                          </small>
                        </div>

                        <span className="tool-chevron">
                          {isExpanded ? '−' : '+'}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="tool-details">
                          <b>Input arguments</b>
                          <pre>
                            {JSON.stringify(tool.args ?? {}, null, 2)}
                          </pre>

                          <b>Tool result</b>
                          <pre>
                            {tool.result !== undefined
                              ? JSON.stringify(
                                  tool.result,
                                  null,
                                  2
                                )
                              : 'Waiting for result...'}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="traceempty">
                  <Utensils size={21} />
                  <span>
                    Tool calls will appear here as Genie works.
                  </span>
                </div>
              )}
            </section>

            <div className="safety">
              <CheckCircle2 size={16} />
              <span>
                <b>Your safety comes first.</b>
                Diet, allergen and order-confirmation checks are
                enforced by the backend.
              </span>
            </div>
          </aside>
        </div>
      </main>

      <footer>
        TWIGGY GENIE <span>·</span> BUILD EDITION
      </footer>

      {showToken && (
        <div className="modalback">
          <div className="modal">
            <div className="modalicon">
              <KeyRound />
            </div>

            <h2>Connect your session</h2>

            <p>
              Paste a bearer token from your Twiggy Commerce API login
              or evaluation-token endpoint.
            </p>

            <input
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Bearer token (without the word Bearer)"
            />

            <div className="modalactions">
              <button
                className="secondary"
                onClick={() => setShowToken(false)}
              >
                Close
              </button>

              <button
                className="primary"
                onClick={saveToken}
                disabled={!token.trim()}
              >
                Connect
              </button>
            </div>

            <small>
              Your token is stored in this browser's local storage and
              sent only to your configured Twiggy services.
            </small>
          </div>
        </div>
      )}
    </div>
  );
}
