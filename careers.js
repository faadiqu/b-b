/* Careers page: team buttons preselect the form, and the form checks itself. Sending opens the visitor’s email app with the details ready. */
{
const $=id=>document.getElementById(id);
const form=$('career-form'),team=$('c-team'),status=$('c-status');
const pick=name=>{if([...team.options].some(o=>o.value===name)){team.value=name;check('c-team')}};
const rules={
  'c-name':v=>v.trim().length<2?'Enter your full name.':'',
  'c-phone':v=>v.replace(/\D/g,'').length<10?'Enter a phone number with at least 10 digits.':'',
  'c-email':v=>!v.trim()?'Enter your email address.':(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())?'This email looks incomplete. Check it and try again.':''),
  'c-team':v=>!v?'Choose the team you want to join.':''
};
function check(id){const el=$(id),msg=rules[id](el.value);$('e-'+id).textContent=msg;el.setAttribute('aria-invalid',!!msg);return !msg}
Object.keys(rules).forEach(id=>$(id).addEventListener('blur',()=>{if($(id).value||$(id).getAttribute('aria-invalid')==='true')check(id)}));
document.querySelectorAll('[data-team]').forEach(a=>a.addEventListener('click',()=>pick(a.dataset.team)));
form.addEventListener('submit',e=>{
  e.preventDefault();status.classList.remove('show');
  const bad=Object.keys(rules).filter(id=>!check(id));
  if(bad.length){$(bad[0]).focus();return}
  const v=id=>$(id).value.trim();
  const body=['Name: '+v('c-name'),'Phone: '+v('c-phone'),'Email: '+v('c-email'),'Team: '+team.value,'Experience: '+$('c-exp').value,v('c-about')&&'About me: '+v('c-about')].filter(Boolean).join('\n');
  location.href='mailto:pro@bbmhospital.com?subject='+encodeURIComponent('Job interest: '+team.value)+'&body='+encodeURIComponent(body);
  status.querySelector('span').innerHTML='Your email app should open with your details ready. Press send there to reach us. If nothing opened, email <a href="mailto:pro@bbmhospital.com">pro@bbmhospital.com</a>.';
  status.classList.add('show');
});
}
