const { LLM_BASE_URL, LLM_API_KEY, LLM_MODEL } = require('../config/env');

async function ask(req, res, next) {
  try {
    const { message, messages, model } = req.body;

    if (!message && (!messages || !messages.length)) {
      return res.status(400).json({ success: false, message: 'message or messages is required' });
    }

    const chatMessages = messages || [{ role: 'user', content: message }];

    const response = await fetch(`${LLM_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: model || LLM_MODEL,
        messages: chatMessages,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      return res.status(response.status).json({ success: false, message: error });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content ?? null;

    res.json({ success: true, reply, raw: data });
  } catch (err) {
    next(err);
  }
}

module.exports = { ask };
