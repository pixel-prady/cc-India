import axios from 'axios';

export async function sendOtp(phone, otp) {
  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_TEMPLATE_ID;
  const senderId = process.env.MSG91_SENDER_ID || 'CIINDIA';
  
  if (authKey === 'your_msg91_key' || !authKey) {
    console.log(`[MOCK MSG91] Sending OTP ${otp} to ${phone}`);
    return true;
  }

  try {
    const response = await axios.post('https://control.msg91.com/api/v5/otp', null, {
      params: {
        template_id: templateId,
        mobile: phone,
        authkey: authKey,
        otp: otp,
        sender: senderId
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error sending OTP via MSG91:', error.message);
    throw error;
  }
}
