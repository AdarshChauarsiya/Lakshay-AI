// Seeds clearly-labelled SAMPLE interview experiences so the Community and Company
// Explorer pages are explorable on a fresh install. They are flagged `isSample`
// and shown with a "Sample data" label — never as genuine candidate reports.
import { pathToFileURL } from 'node:url';
import { User } from './models/User.js';
import { Experience } from './models/Experience.js';

const SAMPLES = [
  { company: 'Acme Fintech', role: 'Backend Developer / SDE 1', experienceLevel: '0-1', outcome: 'selected', difficulty: 3, topics: ['Node.js', 'MongoDB', 'DSA', 'REST APIs'], rounds: [
    { name: 'Online Assessment', type: 'dsa', questions: ['Two-sum variant on a sorted array', 'Find the first non-repeating character in a stream'] },
    { name: 'Technical Round 1', type: 'technical', questions: ['Explain the Node.js event loop phases', 'How would you design idempotent payment APIs?', 'Indexes in MongoDB and compound index ordering'] },
    { name: 'HR', type: 'hr', questions: ['Why fintech?', 'Tell me about a production bug you fixed'] } ], tips: 'Know your projects deeply. They asked about every line on my resume.' },
  { company: 'Acme Fintech', role: 'Full Stack Developer', experienceLevel: '1-3', outcome: 'rejected', difficulty: 4, topics: ['React', 'System Design', 'SQL'], rounds: [
    { name: 'Machine Coding', type: 'technical', questions: ['Build an autocomplete component with debouncing in 60 minutes'] },
    { name: 'System Design', type: 'design', questions: ['Design a ledger service for wallet transactions'] } ], tips: 'Practice machine coding with a timer.' },
  { company: 'Nimbus Cloud', role: 'DevOps Engineer', experienceLevel: '1-3', outcome: 'selected', difficulty: 3, topics: ['Kubernetes', 'Docker', 'CI/CD', 'Linux'], rounds: [
    { name: 'Screening', type: 'technical', questions: ['Difference between a Deployment and a StatefulSet', 'How do you debug a CrashLoopBackOff?'] },
    { name: 'Hands-on', type: 'technical', questions: ['Write a GitHub Actions pipeline that builds and pushes a Docker image'] } ] },
  { company: 'Nimbus Cloud', role: 'Backend Developer / SDE 1', experienceLevel: 'intern', outcome: 'pending', difficulty: 2, topics: ['DSA', 'OOP', 'OS'], rounds: [
    { name: 'Coding Round', type: 'dsa', questions: ['Reverse a linked list in groups of k', 'Level order traversal of a binary tree'] },
    { name: 'CS Fundamentals', type: 'technical', questions: ['Process vs thread', 'What is a deadlock?'] } ] },
  { company: 'Orbit AI Labs', role: 'AI Engineer', experienceLevel: '0-1', outcome: 'selected', difficulty: 4, topics: ['RAG', 'LLMs', 'Python', 'Vector Databases'], rounds: [
    { name: 'Take-home', type: 'technical', questions: ['Build a RAG chatbot over a PDF with citations'] },
    { name: 'Deep Dive', type: 'technical', questions: ['How do you evaluate retrieval quality?', 'How would you reduce hallucinations?', 'Chunking strategies and trade-offs'] },
    { name: 'Culture Fit', type: 'hr', questions: ['What AI paper or tool excited you recently?'] } ], tips: 'Have metrics for your RAG project (latency, accuracy on an eval set).' },
  { company: 'Orbit AI Labs', role: 'AI Backend Engineer', experienceLevel: '1-3', outcome: 'rejected', difficulty: 5, topics: ['System Design', 'LLMs', 'Redis', 'Queues'], rounds: [
    { name: 'System Design', type: 'design', questions: ['Design a scalable LLM inference gateway with rate limiting and caching'] },
    { name: 'Coding', type: 'dsa', questions: ['LRU cache implementation', 'Merge k sorted lists'] } ] },
  { company: 'Kirana Commerce', role: 'Frontend Developer', experienceLevel: '0-1', outcome: 'selected', difficulty: 2, topics: ['React', 'JavaScript', 'CSS'], rounds: [
    { name: 'JS Round', type: 'technical', questions: ['Implement Promise.all polyfill', 'Explain closures and debounce vs throttle'] },
    { name: 'React Round', type: 'technical', questions: ['When does React re-render?', 'Build an infinite scroll list'] } ] },
  { company: 'Kirana Commerce', role: 'Backend Developer / SDE 1', experienceLevel: '1-3', outcome: 'selected', difficulty: 3, topics: ['Node.js', 'Redis', 'System Design', 'SQL'], rounds: [
    { name: 'DSA', type: 'dsa', questions: ['Top K frequent products', 'Meeting rooms II'] },
    { name: 'LLD', type: 'design', questions: ['Design a cart and inventory reservation system'] },
    { name: 'Hiring Manager', type: 'hr', questions: ['A time you disagreed with your lead'] } ] },
];

export async function seedSampleData() {
  if (await Experience.exists({ isSample: true })) return;
  let author = await User.findOne({ email: 'samples@lakshya.ai' });
  if (!author) author = await User.create({ name: 'लक्ष्यAI Samples', email: 'samples@lakshya.ai', password: crypto.randomUUID() });
  const now = Date.now();
  await Experience.insertMany(SAMPLES.map((s, i) => ({ ...s, author: author._id, isSample: true, interviewedAt: new Date(now - (i + 1) * 9 * 86400000) })));
  console.log(`🌱 Seeded ${SAMPLES.length} sample interview experiences`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { connectDB, disconnectDB } = await import('./config/db.js');
  await connectDB();
  await seedSampleData();
  await disconnectDB();
}
