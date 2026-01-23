import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import API_URL from '../config/api';

function AdminCoding() {
  const { token } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    inputFormat: '',
    outputFormat: '',
    constraints: ''
  });

  const fetchQuestions = async () => {
    const res = await fetch(`${API_URL}/api/coding/questions`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    setQuestions(data.data || []);
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  const submitQuestion = async (e) => {
    e.preventDefault();

    await fetch(`${API_URL}/api/admin/coding-questions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(form)
    });

    setForm({
      title: '',
      description: '',
      inputFormat: '',
      outputFormat: '',
      constraints: ''
    });
    setShowForm(false);
    fetchQuestions();
  };

  return (
    <div className="container">
      <h2>💻 Coding Questions (Admin)</h2>

      <button onClick={() => setShowForm(!showForm)}>
        {showForm ? 'Cancel' : 'Add Coding Question'}
      </button>

      {showForm && (
        <form onSubmit={submitQuestion}>
          <input placeholder="Title" value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })} required />

          <textarea placeholder="Description" value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })} required />

          <textarea placeholder="Input Format" value={form.inputFormat}
            onChange={e => setForm({ ...form, inputFormat: e.target.value })} />

          <textarea placeholder="Output Format" value={form.outputFormat}
            onChange={e => setForm({ ...form, outputFormat: e.target.value })} />

          <textarea placeholder="Constraints" value={form.constraints}
            onChange={e => setForm({ ...form, constraints: e.target.value })} />

          <button type="submit">Save</button>
        </form>
      )}

      <hr />

      {questions.map(q => (
        <div key={q.id}>
          <h4>{q.title}</h4>
          <p>{q.description}</p>
        </div>
      ))}
    </div>
  );
}

export default AdminCoding;
