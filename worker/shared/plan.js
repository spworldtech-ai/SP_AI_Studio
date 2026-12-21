export const categories = [
 ['AI & machine learning',2,['How neural networks learn','What is inference?','Why training data matters','How AI assistants work']],
 ['Software engineering & programming',2,['How APIs connect apps','What is version control?','How automated tests work','Understanding React components']],
 ['Humanoid robotics & innovation',2,['How robot balance works','Robot vision explained','Robotic hands and sensors','How robots navigate indoors']],
 ['Cybersecurity education',1,['Recognizing phishing','Why passkeys help','Keeping software updated','How backups protect data']],
 ['Cloud computing',1,['What is cloud storage?','How serverless computing works','Containers explained','What is a load balancer?']],
 ['Business technology & automation',1,['Automating repetitive workflows','How digital inventory works','What is a CRM?','How dashboards help teams']],
 ['AI software reviews & tutorials',1,['How to compare AI coding tools','Checking AI-generated answers','Using AI for brainstorming','How to evaluate an AI assistant']]
];
export const platforms=['facebook','instagram','tiktok','youtube'];
const gospel=[['Robotic gospel preaching',['Practicing kindness','Hope during uncertainty','The value of forgiveness','Serving others','Gratitude in everyday life','Faith and patience']],['Robotic Bible stories',['The Good Samaritan','Ruth and Naomi','The lost sheep','Joseph and forgiveness','The wise builder','Esther and courage']]];
export function dailyPlan(date,target=10){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Invalid date');
 if(!Number.isInteger(target)||target<1||target>50)throw Error('Invalid daily target');
 const day=Math.floor(Date.parse(date)/86400000),half=Math.floor(target/2),quarter=Math.floor(half/2)+(day%2===0?half%2:0);
 const tech=categories.flatMap(([category,count,topics])=>Array.from({length:count},(_,i)=>({category,topics,index:i})));
 const groups=[...Array.from({length:quarter},()=>({category:gospel[0][0],topics:gospel[0][1],index:0})),...Array.from({length:half-quarter},()=>({category:gospel[1][0],topics:gospel[1][1],index:0})),...Array.from({length:target-half},(_,i)=>tech[(i+day)%tech.length])];
 const angles=['a practical example','a clear beginner explanation','a reflective question','a common misconception','a real-life application','a different perspective'];
 return groups.map(({category,topics,index},i)=>({id:`${date}-${String(i+1).padStart(2,'0')}`,category,topic:topics[(day+i+index)%topics.length]+' — '+angles[(Math.floor(i/topics.length)+day)%angles.length],slot:i+1,platforms:[...platforms],duration:30,orientation:'vertical',resolution:'1080p',format:'short'}));
}
