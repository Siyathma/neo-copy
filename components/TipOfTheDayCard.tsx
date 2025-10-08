import React from "react";
import Image from "next/image";

const tips = [
  {
    text: "Start with simple projects and gradually increase complexity as you learn.",
    image: "/tips/simple-start.svg",
    alt: "Simple projects illustration"
  },
  {
    text: "Always test your code after making changes to catch errors early.",
    image: "/tips/testing.svg",
    alt: "Testing code illustration"
  },
  {
    text: "Use comments to explain complex logic - your future self will thank you!",
    image: "/tips/comments.svg",
    alt: "Code comments illustration"
  },
  {
    text: "Break down large problems into smaller, manageable tasks.",
    image: "/tips/breakdown.svg",
    alt: "Breaking down problems illustration"
  },
  {
    text: "Don't be afraid to experiment - learning happens through trial and error.",
    image: "/tips/experiment.svg",
    alt: "Experimentation illustration"
  },
  {
    text: "Save your work frequently and use version control to track changes.",
    image: "/tips/save-work.svg",
    alt: "Version control illustration"
  },
  {
    text: "Read documentation carefully - it's your best friend when learning new concepts.",
    image: "/tips/documentation.svg",
    alt: "Reading documentation illustration"
  },
  {
    text: "Practice coding regularly - consistency is key to mastering programming.",
    image: "/tips/practice.svg",
    alt: "Practice coding illustration"
  },
  {
    text: "Debug systematically by checking one thing at a time instead of guessing.",
    image: "/tips/debugging.svg",
    alt: "Debugging illustration"
  },
  {
    text: "Learn keyboard shortcuts to code faster and more efficiently.",
    image: "/tips/shortcuts.svg",
    alt: "Keyboard shortcuts illustration"
  },
  {
    text: "Take breaks when stuck - sometimes the best solutions come when you step away.",
    image: "/tips/breaks.svg",
    alt: "Taking breaks illustration"
  },
  {
    text: "Connect components correctly - double-check your wiring before powering on.",
    image: "/tips/wiring.svg",
    alt: "Circuit wiring illustration"
  },
  {
    text: "Start with examples and modify them to understand how things work.",
    image: "/tips/examples.svg",
    alt: "Learning from examples illustration"
  },
  {
    text: "Keep your workspace organized - a tidy desk leads to a clear mind.",
    image: "/tips/organize.svg",
    alt: "Organized workspace illustration"
  },
  {
    text: "Ask for help when needed - collaboration accelerates learning.",
    image: "/tips/help.svg",
    alt: "Asking for help illustration"
  },
];

function getTodayTip() {
  // Show tips in order, one per day
  const startDate = new Date('2025-01-01'); // Reference start date
  const today = new Date();
  const daysSinceStart = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const tipIndex = daysSinceStart % tips.length;
  return tips[tipIndex];
}

export default function TipOfTheDayCard() {
  const tip = getTodayTip();

  return (
    <div className="rounded-2xl shadow bg-white p-4 sm:p-6 w-full max-w-full min-w-[320px]">
      <div className="flex flex-row items-center justify-between mb-4">
        <span className="flex items-center gap-3">
          <span className="w-10 h-10 flex items-center justify-center rounded-full shadow-lg bg-[#FF9C32]">
            <Image src="/TipOfTheDay.svg" alt="Tip" width={22} height={22} />
          </span>
          <span className="text-lg font-bold text-[#222E3A]">
            Tip of the day
          </span>
        </span>
      </div>
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
        <p className="text-sm text-gray-700 leading-relaxed font-medium">
          {tip.text}
        </p>
      </div>
    </div>
  );
}
