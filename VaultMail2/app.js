const API_BASE = "https://api.mail.tm";

let token = "";
let currentEmail = "";
let currentPassword = "";
let currentOtp = "";

let refreshTimer = null;

let allMessages = [];
let currentMailText = "";

const mailboxes = [];
let activeMailbox = null;

const otpHistoryData = [];

const stats = {
received:0,
otp:0
};

const emailInput =
document.getElementById(
"emailAddress"
);

const generateBtn =
document.getElementById(
"generateBtn"
);

const refreshBtn =
document.getElementById(
"refreshBtn"
);

const copyEmailBtn =
document.getElementById(
"copyEmailBtn"
);

const copyOtpBtn =
document.getElementById(
"copyOtpBtn"
);

const translateBtn =
document.getElementById(
"translateBtn"
);

const themeBtn =
document.getElementById(
"themeBtn"
);

const mailList =
document.getElementById(
"mailList"
);

const mailContent =
document.getElementById(
"mailContent"
);

const domainLabel =
document.getElementById(
"domainLabel"
);

const mailCount =
document.getElementById(
"mailCount"
);

const messageCounter =
document.getElementById(
"messageCounter"
);

const statEmails =
document.getElementById(
"statEmails"
);

const otpCode =
document.getElementById(
"otpCode"
);

const otpHistory =
document.getElementById(
"otpHistory"
);

const searchInput =
document.getElementById(
"searchInput"
);

const languageSelect =
document.getElementById(
"languageSelect"
);

const statusText =
document.getElementById(
"statusText"
);

const statusDot =
document.querySelector(
".status-dot"
);

function setStatus(
text,
type="active"
){

if(statusText){
statusText.textContent =
text;
}

if(statusDot){

statusDot.classList.remove(
"error"
);

if(type==="error"){
statusDot.classList.add(
"error"
);
}

}

}
function randomString(length){

const chars =
"abcdefghijklmnopqrstuvwxyz0123456789";

let result = "";

for(
let i=0;
i<length;
i++
){

result += chars[
Math.floor(
Math.random() *
chars.length
)
];

}

return result;

}

async function getDomain(){

const res =
await fetch(
API_BASE +
"/domains"
);

const data =
await res.json();

return data[
"hydra:member"
][0].domain;

}
async function createMailbox(){

try{

setStatus(
"Creating..."
);

const domain =
await getDomain();

if(domainLabel){
domainLabel.textContent =
domain;
}

currentEmail =
randomString(10)
+
"@"
+
domain;

currentPassword =
randomString(12);

const createRes =
await fetch(
API_BASE +
"/accounts",
{
method:"POST",
headers:{
"Content-Type":
"application/json"
},
body:JSON.stringify({
address:
currentEmail,
password:
currentPassword
})
}
);

if(!createRes.ok){

throw new Error(
"계정 생성 실패"
);

}

const tokenRes =
await fetch(
API_BASE +
"/token",
{
method:"POST",
headers:{
"Content-Type":
"application/json"
},
body:JSON.stringify({
address:
currentEmail,
password:
currentPassword
})
}
);

const tokenData =
await tokenRes.json();

token =
tokenData.token;

emailInput.value =
currentEmail;

mailboxes.push({

email:
currentEmail,

password:
currentPassword,

token:
token

});

activeMailbox =
mailboxes.length - 1;

renderMailboxTabs();

addActivity(
"새 이메일 생성"
);

setStatus(
"Active"
);

await loadMessages();

startAutoRefresh();

}catch(error){

console.error(
error
);

setStatus(
"Error",
"error"
);

}

}
function renderMailboxTabs(){

const tabs =
document.getElementById(
"mailboxTabs"
);

if(!tabs){
return;
}

tabs.innerHTML = "";

mailboxes.forEach(
(box,index)=>{

const btn =
document.createElement(
"button"
);

btn.className =
"mailbox-tab";

btn.textContent =
box.email;

btn.onclick =
()=>{

switchMailbox(
index
);

};

tabs.appendChild(
btn
);

});

}

function switchMailbox(index){

activeMailbox =
index;

token =
mailboxes[index].token;

currentEmail =
mailboxes[index].email;

emailInput.value =
currentEmail;

loadMessages();

addActivity(
"이메일 전환"
);

}
function addActivity(text){

const feed =
document.getElementById(
"activityFeed"
);

if(!feed){
return;
}

const li =
document.createElement(
"li"
);

li.textContent =
new Date()
.toLocaleTimeString()
+
" • "
+
text;

feed.prepend(
li
);

}
let expireTime =
Date.now() +
86400000;

function startCountdown(){

setInterval(()=>{

const remain =
expireTime -
Date.now();

const h =
String(
Math.floor(
remain /
3600000
)
).padStart(
2,
"0"
);

const m =
String(
Math.floor(
remain %
3600000 /
60000
)
).padStart(
2,
"0"
);

const s =
String(
Math.floor(
remain %
60000 /
1000
)
).padStart(
2,
"0"
);

const el =
document.getElementById(
"countdown"
);

if(el){

el.textContent =
`${h}:${m}:${s}`;

}

},1000);

}
function classifyMail(mail){

const text =
(
(mail.subject||"")
+
" "
+
(mail.intro||"")
).toLowerCase();

if(
/otp|verification|code/.test(text)
){
return "🔐 OTP";
}

if(
/invoice|payment|receipt/.test(text)
){
return "💳 PAYMENT";
}

if(
/welcome|confirm/.test(text)
){
return "👤 SIGNUP";
}

if(
/security|alert/.test(text)
){
return "🛡 SECURITY";
}

if(
/discount|sale|offer/.test(text)
){
return "📢 MARKETING";
}

return "📧 GENERAL";

}