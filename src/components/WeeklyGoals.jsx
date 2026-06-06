import React, { useEffect, useState } from "react";

export default function WeeklyGoals() {
  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem("weeklyGoals");
    return saved ? JSON.parse(saved) : [{ text: "", completed: false }];
  });

  useEffect(() => {
    localStorage.setItem("weeklyGoals", JSON.stringify(tasks));
  }, [tasks]);

  const handleTaskChange = (index, value) => {
    const newTasks = [...tasks];
    newTasks[index].text = value;
    setTasks(newTasks);
  };

  const toggleTaskCompletion = (index) => {
    const newTasks = [...tasks];
    newTasks[index].completed = !newTasks[index].completed;
    setTasks(newTasks);
  };

  const addTask = () => {
    setTasks([...tasks, { text: "", completed: false }]);
  };

  return (
    <div className="sticky top-0 h-[calc(100vh-6rem)] overflow-y-auto bg-white border-l border-gray-200 p-4">
      <h2 className="text-lg font-semibold mb-2">Goals / Tasks</h2>
      <ul className="space-y-2">
        {tasks.map((task, idx) => (
          <li key={idx} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={task.completed}
              onChange={() => toggleTaskCompletion(idx)}
              className="accent-blue-600"
            />
            <input
              type="text"
              className={`flex-1 border border-gray-300 rounded px-2 py-1 ${
                task.completed ? "line-through text-gray-400" : ""
              }`}
              placeholder={`Goal ${idx + 1}`}
              value={task.text}
              onChange={(e) => handleTaskChange(idx, e.target.value)}
            />
          </li>
        ))}
      </ul>
      <button
        onClick={addTask}
        className="mt-2 text-blue-600 hover:underline text-sm"
      >
        + Add Task
      </button>
    </div>
  );
}
