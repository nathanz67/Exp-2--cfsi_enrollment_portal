// email-config.js - how the "Forgot password?" email gets sent.
//
// "demo"    Nothing is emailed. The popup shows a pretend inbox with the reset link, so you can
//           test and show the project without any setup. (Anyone using the page could click that
//           link, so keep this for demos only.)
//
// "emailjs" A real email is sent through EmailJS (emailjs.com). Their free plan can send from your
//           Gmail. Steps:
//             1. Create an EmailJS account and add an Email Service > Gmail. Copy its Service ID.
//             2. Create an Email Template. Set "To email" to {{to_email}} and use these in the
//                message: {{to_name}}, {{reset_link}}, {{expires_minutes}}. Copy its Template ID.
//             3. Account > General: copy your Public Key.
//             4. Paste the three values below and change provider to "emailjs".
window.CFSI_EMAIL = {
  provider: "emailjs",
  emailjs: {
    serviceId: "service_abc1234",
    templateId: "template_abc1234",
    publicKey: "yourPublicKeyHere"
  }
};