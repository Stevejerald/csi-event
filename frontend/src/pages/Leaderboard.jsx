import { useEffect, useState } from 'react';
import API_URL from '../config/api';

function Leaderboard() {
  const [leaders, setLeaders] = useState([]);

  useEffect(() => {
    fetch(`${API_URL}/api/coding/leaderboard`)
      .then(res => res.json())
      .then(data => setLeaders(data.data));
  }, []);

  return (
    <div className="container">
      <h2>🏆 Leaderboard</h2>

      <table>
        <thead>
          <tr>
            <th>Rank</th>
            <th>Name</th>
            <th>Score</th>
          </tr>
        </thead>
        <tbody>
          {leaders.map((l, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{l.full_name}</td>
              <td>{l.total_score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Leaderboard;
