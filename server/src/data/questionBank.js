// Curated fallback question bank (used when AI is unavailable, and to seed plans).
export const QUESTION_BANK = {
  'JavaScript Fundamentals': {
    category: 'Language',
    questions: [
      { q: 'Explain closures with a practical example.', a: 'A closure is a function that retains access to variables from its lexical scope even after the outer function returns. Example: a counter factory `function makeCounter(){ let c = 0; return () => ++c; }` — each counter keeps its own private `c`. Used for data privacy, memoization, and partial application.', d: 'easy', f: ['How can closures cause memory leaks?', 'How does a closure inside a loop behave with var vs let?'] },
      { q: 'How does the event loop work in JavaScript?', a: 'JS runs on a single call stack. Async callbacks are queued: microtasks (Promise callbacks, queueMicrotask) run right after the current task completes and before rendering; macrotasks (setTimeout, I/O) run one per loop tick. So `Promise.resolve().then(a)` runs before `setTimeout(b, 0)`.', d: 'medium', f: ['What is the output order of a mixed setTimeout/Promise snippet?', 'What is starvation of the macrotask queue?'] },
      { q: 'Difference between == and ===, and null vs undefined?', a: '`===` compares without type coercion; `==` coerces types first. `undefined` means a variable was declared but not assigned; `null` is an intentional empty value. `null == undefined` is true but `null === undefined` is false.', d: 'easy', f: ['What does typeof null return and why?'] },
      { q: 'Explain `this` binding rules.', a: 'Default binding (undefined in strict mode), implicit binding (obj.method()), explicit binding (call/apply/bind), `new` binding, and arrow functions which capture `this` lexically from the enclosing scope.', d: 'medium', f: ['Why do arrow functions make bad object methods?'] },
    ],
  },
  'Node.js & Express': {
    category: 'Backend',
    questions: [
      { q: 'Why is Node.js good for I/O-heavy workloads but not CPU-heavy ones?', a: 'Node uses a single-threaded event loop with non-blocking I/O delegated to libuv, so thousands of concurrent I/O operations are cheap. CPU-heavy work blocks the event loop and stalls every request; offload it to worker_threads, a separate service, or a job queue.', d: 'medium', f: ['How would you process a 2 GB CSV upload in Node?', 'What is the libuv thread pool used for?'] },
      { q: 'How does middleware work in Express?', a: 'Middleware are functions `(req, res, next)` executed in registration order. Each can modify req/res, end the response, or call `next()` to continue. Error middleware has 4 args `(err, req, res, next)`. Used for auth, logging, parsing, validation.', d: 'easy', f: ['How do you handle errors from async route handlers?'] },
      { q: 'How would you implement rate limiting for an API?', a: 'Track requests per key (IP/user/API key) in a time window. For a single instance use in-memory counters; for multiple instances use Redis with a fixed window, sliding window log, or token bucket algorithm. Return 429 with Retry-After.', d: 'medium', f: ['Compare token bucket and sliding window.'] },
      { q: 'Explain streams in Node.js and when you would use them.', a: 'Streams process data in chunks (Readable, Writable, Duplex, Transform) instead of loading everything into memory. Use them for large files, proxies, and compression. `pipeline()` handles backpressure and errors.', d: 'medium', f: ['What is backpressure?'] },
    ],
  },
  'React Fundamentals': {
    category: 'Frontend',
    questions: [
      { q: 'What triggers a re-render in React and how do you prevent unnecessary ones?', a: 'State changes, parent re-renders, and context value changes. Prevent with React.memo, useMemo/useCallback for stable references, splitting state close to where it is used, and selector-based stores.', d: 'medium', f: ['When is useMemo actually harmful?'] },
      { q: 'Explain useEffect cleanup and dependency arrays.', a: 'The effect runs after render; it re-runs when dependencies change. The returned cleanup runs before the next effect and on unmount — used to remove listeners, cancel requests, or clear timers.', d: 'easy', f: ['Why does StrictMode run effects twice in dev?'] },
      { q: 'What are keys and why do they matter in lists?', a: 'Keys help React’s reconciliation identify which items changed, were added, or removed. Stable unique keys preserve component state; index keys break when items are reordered.', d: 'easy', f: [] },
    ],
  },
  'Databases (MongoDB & SQL)': {
    category: 'Databases',
    questions: [
      { q: 'How do indexes work and what are their trade-offs?', a: 'Indexes (typically B-trees) let the DB find rows without scanning the whole table. They speed up reads but slow writes and use storage. Compound index field order matters (equality → sort → range).', d: 'medium', f: ['How do you find a slow query in MongoDB?', 'What is a covered query?'] },
      { q: 'When would you choose MongoDB over PostgreSQL?', a: 'MongoDB suits flexible/evolving schemas, document-shaped data read together, and horizontal scaling. PostgreSQL suits relational data with joins, strong consistency, complex transactions and reporting.', d: 'medium', f: ['Does MongoDB support transactions?'] },
      { q: 'Explain ACID and isolation levels.', a: 'Atomicity, Consistency, Isolation, Durability. Isolation levels — read uncommitted, read committed, repeatable read, serializable — trade consistency for concurrency, preventing dirty reads, non-repeatable reads, and phantom reads respectively.', d: 'hard', f: [] },
      { q: 'Embedding vs referencing in MongoDB schema design?', a: 'Embed when data is read together and bounded in size (one-to-few). Reference when data grows unbounded, is shared, or accessed independently (one-to-many / many-to-many).', d: 'medium', f: [] },
    ],
  },
  'Data Structures & Algorithms': {
    category: 'DSA',
    questions: [
      { q: 'Find the length of the longest substring without repeating characters.', a: 'Sliding window with a hash map of last-seen indices. Move `left` to `max(left, lastSeen[c] + 1)` when a repeat appears; track `right - left + 1`. O(n) time, O(min(n, charset)) space.', d: 'medium', f: ['What if the input is a stream?'] },
      { q: 'Detect a cycle in a linked list.', a: 'Floyd’s tortoise and hare: slow moves 1 step, fast moves 2. If they meet, there is a cycle. To find the start, reset one pointer to head and move both 1 step until they meet. O(n) time, O(1) space.', d: 'easy', f: ['Prove why the reset trick finds the start.'] },
      { q: 'Top K frequent elements.', a: 'Count with a hash map, then use a min-heap of size k (O(n log k)) or bucket sort by frequency (O(n)).', d: 'medium', f: [] },
      { q: 'Number of islands in a grid.', a: 'Iterate cells; on each unvisited land cell run DFS/BFS marking connected land visited and increment the count. O(rows*cols).', d: 'medium', f: ['How would you solve it with Union-Find?'] },
    ],
  },
  'System Design': {
    category: 'Design',
    questions: [
      { q: 'Design a URL shortener.', a: 'APIs: POST /shorten, GET /:code. Generate codes via base62 of a unique ID (counter/Snowflake) to avoid collisions. Store code→URL in a KV/DB, cache hot codes in Redis, 301/302 redirect. Scale reads with replicas + CDN; add analytics asynchronously via a queue.', d: 'medium', f: ['How do you handle custom aliases?', 'How to expire links?'] },
      { q: 'How would you design a notification system?', a: 'Producers publish events to a queue (Kafka/SQS). Workers fan out per channel (email/SMS/push) with user preferences, templating, retries with exponential backoff, idempotency keys and a dead-letter queue. Track delivery status.', d: 'hard', f: [] },
      { q: 'Explain caching strategies.', a: 'Cache-aside (lazy loading), write-through, write-behind, and read-through. Choose eviction (LRU/LFU) and TTLs; handle stampedes with locks or request coalescing; invalidate on writes.', d: 'medium', f: [] },
    ],
  },
  'OOP & SOLID': {
    category: 'Fundamentals',
    questions: [
      { q: 'Explain SOLID principles with examples.', a: 'Single Responsibility (one reason to change), Open/Closed (extend without modifying), Liskov Substitution (subtypes substitutable), Interface Segregation (small focused interfaces), Dependency Inversion (depend on abstractions).', d: 'medium', f: ['Give a real violation of LSP.'] },
      { q: 'Composition vs inheritance?', a: 'Inheritance models "is-a" and couples child to parent implementation. Composition models "has-a", is more flexible and testable. Prefer composition unless there is a true subtype relationship.', d: 'easy', f: [] },
    ],
  },
  'Operating Systems & Networks': {
    category: 'CS Fundamentals',
    questions: [
      { q: 'Process vs thread?', a: 'A process has its own memory space; threads share memory within a process. Threads are lighter to create and switch but need synchronization (mutexes) to avoid race conditions.', d: 'easy', f: ['What is a deadlock and its four conditions?'] },
      { q: 'What happens when you type a URL in the browser?', a: 'DNS resolution → TCP handshake → TLS handshake → HTTP request → server processing → response → browser parses HTML, fetches CSS/JS, builds DOM/CSSOM, layout, paint.', d: 'medium', f: ['Where can caching happen in this flow?'] },
      { q: 'TCP vs UDP?', a: 'TCP is connection-oriented, reliable and ordered with congestion control. UDP is connectionless, faster, no delivery guarantees — used for streaming, gaming, DNS.', d: 'easy', f: [] },
    ],
  },
  'HR & Behavioural': {
    category: 'Behavioural',
    questions: [
      { q: 'Tell me about yourself.', a: 'Use Present–Past–Future: current role and key strength, 1–2 relevant achievements with impact, and why this role is the logical next step. Keep it under 2 minutes.', d: 'easy', f: ['Why are you leaving your current company?'] },
      { q: 'Describe a time you handled a conflict in your team.', a: 'Use STAR: Situation, Task, Action (what YOU did — listened, aligned on data, proposed a compromise), Result (measurable outcome and what you learned).', d: 'medium', f: [] },
      { q: 'Tell me about a failure.', a: 'Pick a real, moderate failure; own it without blaming; focus on what you changed afterwards and evidence the change worked.', d: 'medium', f: [] },
    ],
  },
  'AI & LLM Engineering': {
    category: 'AI',
    questions: [
      { q: 'Explain how RAG works and when to use it.', a: 'Retrieval-Augmented Generation: chunk documents, embed them, store in a vector DB; at query time embed the question, retrieve top-k similar chunks, and inject them into the prompt. Use when the model needs private or fresh knowledge without fine-tuning.', d: 'medium', f: ['How do you evaluate retrieval quality?', 'How do you pick chunk size?'] },
      { q: 'How do you get reliable structured output from an LLM?', a: 'Use JSON mode / tool calling, provide a schema, validate with Zod/Pydantic, retry on failure with the validation error, and keep temperature low.', d: 'medium', f: [] },
      { q: 'How would you reduce LLM cost and latency in production?', a: 'Cache responses, use smaller models for simple tasks, trim prompts, stream outputs, batch requests, and route by task difficulty.', d: 'medium', f: [] },
    ],
  },
};

// Which bank topics map to which role (used to prioritise a plan).
export const ROLE_TOPICS = {
  'backend-sde1': ['Data Structures & Algorithms', 'Node.js & Express', 'Databases (MongoDB & SQL)', 'JavaScript Fundamentals', 'System Design', 'OOP & SOLID', 'Operating Systems & Networks', 'HR & Behavioural'],
  fullstack: ['JavaScript Fundamentals', 'React Fundamentals', 'Node.js & Express', 'Databases (MongoDB & SQL)', 'Data Structures & Algorithms', 'System Design', 'HR & Behavioural'],
  frontend: ['JavaScript Fundamentals', 'React Fundamentals', 'Data Structures & Algorithms', 'Operating Systems & Networks', 'HR & Behavioural'],
  'ai-engineer': ['AI & LLM Engineering', 'Data Structures & Algorithms', 'System Design', 'Databases (MongoDB & SQL)', 'HR & Behavioural'],
  'ai-backend': ['AI & LLM Engineering', 'Node.js & Express', 'Databases (MongoDB & SQL)', 'System Design', 'Data Structures & Algorithms', 'HR & Behavioural'],
  devops: ['Operating Systems & Networks', 'System Design', 'Data Structures & Algorithms', 'HR & Behavioural'],
  'data-engineer': ['Databases (MongoDB & SQL)', 'Data Structures & Algorithms', 'System Design', 'HR & Behavioural'],
  qa: ['JavaScript Fundamentals', 'Data Structures & Algorithms', 'OOP & SOLID', 'HR & Behavioural'],
};
