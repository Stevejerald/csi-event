import { useState } from "react";

function InvertedTriangle() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");

  const runProgram = () => {
    setError("");
    setOutput("");

    const n = parseInt(input);

    if (isNaN(n) || n <= 0) {
      setError("Please enter a valid positive integer");
      return;
    }

    let result = "";

    for (let i = n; i >= 1; i--) {
      let row = "";
      for (let j = 1; j <= i; j++) {
        row += "* ";
      }
      result += row.trim();
      if (i > 1) result += "\n";
    }

    setOutput(result);
  };

  return (
    <div className="container">
      <h2>💻 Coding Round</h2>

      <h3>Inverted Right Triangle Pattern</h3>

      <p>
        Write a program to print an inverted right-angled triangle pattern using
        the <b>*</b> symbol.
        <br />
        The number of rows <b>n</b> is given as input. The first row contains
        <b> n</b> stars, and each subsequent row contains one star less than the
        previous row.
      </p>

      <h4>Test Cases</h4>
      <pre>
Input:
4
Output:
* * * *
* * *
* *
*

Input:
3
Output:
* * *
* *
*

Input:
5
Output:
* * * * *
* * * *
* * *
* *
*
      </pre>

      <hr />

      <h4>Enter Input</h4>
      <input
        type="number"
        placeholder="Enter n"
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />

      <br /><br />

      <button onClick={runProgram}>▶ Run</button>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {output && (
        <>
          <h4>Output</h4>
          <pre
            style={{
              background: "#f3f3f3",
              padding: "10px",
              fontFamily: "monospace"
            }}
          >
            {output}
          </pre>
        </>
      )}
    </div>
  );
}

export default InvertedTriangle;
