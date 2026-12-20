// Local-only demonstration: no send, inference, storage or service calls.
function attachDraft(formId,inputId,outputId,className,prefix){
  const form=document.getElementById(formId),input=document.getElementById(inputId),output=document.getElementById(outputId);
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const value=input.value.trim();if(!value)return;
    const p=document.createElement("p");p.className=className;p.textContent=prefix+value;output.append(p);
    input.value="";input.focus();
  });
}
attachDraft("chat-form","prompt","chat-drafts","draft","Local prompt draft: ");
attachDraft("message-form","message","message-thread","outgoing","Unsent preview: ");
const viewer=document.getElementById("photo-viewer");
let trigger;
for(const button of document.querySelectorAll("[data-photo]")){
  button.addEventListener("click",()=>{
    trigger=button;document.getElementById("photo-name").textContent=button.dataset.photo;
    document.getElementById("photo-art").replaceChildren(button.querySelector("svg").cloneNode(true));
    viewer.showModal();
  });
}
viewer.addEventListener("close",()=>trigger?.focus());

