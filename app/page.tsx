"use client";

import React, { useState, useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import Die from "../components/Die";
import { RollPoints } from "../types/types";
import ScoreTable from "../components/ScoreTable";
import { sumDice, groupDice } from "../utils/countDice";
import { numToString } from "../utils/numsToStrings";
import { Dice } from "../types/types";

const rollPointsDefault = {
  one: 0,
  two: 0,
  three: 0,
  four: 0,
  five: 0,
  six: 0,
  threeOAK: 0,
  fourOAK: 0,
  fullHouse: 0,
  smallS: 0,
  largeS: 0,
  yahtzee: 0,
  chance: 0,
};

const diceDefault = [
  { number: 1, string: "one", roll: "", selected: false },
  { number: 2, string: "two", roll: "", selected: false },
  { number: 3, string: "three", roll: "", selected: false },
  { number: 4, string: "four", roll: "", selected: false },
  { number: 5, string: "five", roll: "", selected: false },
];

const maxRolls = 10;

function calculatePoints(dice: Dice): RollPoints {
  const points = { ...rollPointsDefault };
  const sortedRoll = dice
    .map((die) => die.roll)
    .filter((roll): roll is number => typeof roll === "number")
    .sort();
  if (sortedRoll.length !== dice.length) return points;

  const joinedRoll = sortedRoll.join("");
  const groupedDice = groupDice(sortedRoll);

  Object.entries(groupedDice).forEach(([value, count]) => {
    points[numToString[Number(value)]] = Number(value) * count;
  });

  points.chance = sumDice(sortedRoll);

  if (/(.)\1{4}/.test(joinedRoll)) {
    points.yahtzee = 50;
  }
  if (/(.)\1{3}/.test(joinedRoll)) {
    points.fourOAK = sumDice(sortedRoll);
  }
  if (
    /(.)\1{2}(.)\2|(.)\3(.)\4{2}/.test(joinedRoll) &&
    !/(.)\1{4}/.test(joinedRoll)
  ) {
    points.fullHouse = 25;
  }
  if (/(.)\1{2}/.test(joinedRoll)) {
    points.threeOAK = sumDice(sortedRoll);
  }
  if (/1234|2345|3456/.test(joinedRoll.replace(/(.)\1/, "$1"))) {
    points.smallS = 30;
  }
  if (/12345|23456/.test(joinedRoll.replace(/(.)\1/, "$1"))) {
    points.largeS = 40;
  }
  return points;
}

function App() {
  const [dice, setDice] = useState<Dice>(diceDefault);
  const [rollsLeft, setRollsLeft] = useState<number>(maxRolls);
  const socket = useRef<Socket | null>(null);
  const rollPoints = calculatePoints(dice);

  useEffect(() => {
    let active = true;
    async function initializeSocket() {
      try {
        const response = await fetch("/api/socket");
        if (!response.ok) {
          throw new Error(`Socket initialization failed: ${response.status}`);
        }
        if (!active) return;
        const connection = io();
        socket.current = connection;
        connection.on("connect", () => console.log("connected"));
        connection.on("connect_error", (error) =>
          console.error("Socket connection failed", error)
        );
        connection.on("sendRoll", (msg: string) => console.log(msg));
      } catch (error) {
        console.error("Socket initialization failed", error);
      }
    }
    initializeSocket();
    return () => {
      active = false;
      socket.current?.disconnect();
      socket.current = null;
    };
  }, []);

  function toggleSelected(number: number) {
    if (rollsLeft) {
      const newDice = dice.map((die) => {
        if (die.number === number) {
          return { ...die, selected: !die.selected };
        }
        return die;
      });
      setDice(newDice);
    }
  }

  function rollDice() {
    if (rollsLeft) {
      const newDice = dice.map((die) => {
        if (die.selected) return die;
        const element = document.getElementById(`dice${die.number}`);
        const diceRoll = Math.floor(Math.random() * 6 + 1);
        for (let i = 1; i <= 6; i++) {
          element?.classList.remove("show-" + i);
          if (diceRoll === i) element?.classList.add("show-" + i);
        }
        return { ...die, roll: diceRoll };
      });
      setDice(newDice);
      socket.current?.emit("receiveRoll", newDice);
      // Update the remaining rolls to the state
      setRollsLeft((prevRolls) => prevRolls - 1);
    }
  }

  function resetGame() {
    setRollsLeft(maxRolls);
    setDice(diceDefault);
  }

  return (
    <div className="App flex flex-col justify-center items-center">
      <div
        className="
      rounded-lg 
      w-full lg:w-5/6 xl:w-3/5
      h-full lg:h-[95%] 
      bg-basic-white"
      >
        <div className="lg:rounded-t-lg bg-gradient-to-r from-teal-blue to-teal-dark xs:p-[12px] md:p-[20px] lg:p-[50px]">
          <div className="flex justify-center items-center my-10">
            <div
              className={`opacity-${
                rollsLeft - 3
              } container flex justify-between`}
            >
              {dice.map((die) => (
                <Die
                  key={die.number}
                  nameN={die.number}
                  nameS={die.string}
                  selected={die.selected}
                  onClick={toggleSelected}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="roll-button m-5 w-100% flex justify-between">
          <button
            onClick={rollDice}
            className="bg-orange-400 hover:bg-orange-500 text-white font-bold py-2 px-4 rounded w-[49%] disabled:opacity-[0.3] disabled:bg-orange-400"
            disabled={!rollsLeft}
          >
            <span className="flex justify-between">
              <span>Roll dice</span>
              <span className="bg-white w-[24px] h-[24px] rounded-full text-orange-500 font-[900] ">
                {rollsLeft}
              </span>
            </span>
          </button>
          <button
            onClick={() => console.log("Played")}
            className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-[0.3] disabled:bg-emerald-500 text-white font-bold py-2 px-4 rounded w-[49%]"
          >
            Play
          </button>
        </div>
        <div className="px-[20px]">
          <ScoreTable rollPoints={rollPoints} />
        </div>
        <button
          onClick={resetGame}
          className="bg-red-500 hover:bg-red-600 disabled:opacity-[0.4] text-white font-bold py-2 px-4 rounded w-[49%]"
        >
          Start all over!
        </button>
      </div>
    </div>
  );
}

export default App;
