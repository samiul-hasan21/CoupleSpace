import { useId } from "react";
export const moods = ["Happy", "Loved", "Calm", "Tired", "Sad"];
export function Face({ n }: { n: number }) {
  const id = useId();
  const [light, dark, ink] = [
    ["#ffe786", "#ffc451", "#814217"],
    ["#ffbabb", "#ff8f95", "#843437"],
    ["#b9e9cc", "#83ceb1", "#315e4f"],
    ["#dcccf6", "#b3a1e2", "#584282"],
    ["#b9dfff", "#89b8ef", "#304e83"],
  ][n];
  return (
    <svg className="face" viewBox="0 0 60 60" aria-hidden>
      <defs>
        <radialGradient id={id} cx="42%" cy="28%" r="70%">
          <stop stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
      </defs>
      <circle fill={"url(#" + id + ")"} cx="30" cy="31" r="26" />
      <ellipse
        cx="17"
        cy="15"
        rx="5"
        ry="2.5"
        transform="rotate(-35 17 15)"
        fill="#fff"
        opacity=".42"
      />
      <g fill="#f57577" opacity={n < 2 ? 0.62 : 0.4}>
        <ellipse cx="13.5" cy="35" rx="5" ry="3.5" />
        <ellipse cx="46.5" cy="35" rx="5" ry="3.5" />
      </g>
      <g stroke={ink} strokeWidth="2.7" fill="none" strokeLinecap="round">
        {n === 0 ? (
          <>
            <path d="M15 29q4-10 9 0M36 29q4-10 9 0" />
            <path d="M22 35 Q30 37 38 35Q36 45 30 45Q24 45 22 35" fill={ink} />
            <path d="M27 42q3-2 6 0" stroke="#ff927b" />
          </>
        ) : n === 1 ? (
          <>
            <path
              stroke="none"
              fill="#df3754"
              d="M20 33C-1 20 17 15 20 23C25 14 40 22 20 33M40 33C20 20 37 15 40 23C45 14 60 22 40 33"
            />
            <path d="M24 37q6 8 12 0" />
          </>
        ) : n === 4 ? (
          <>
            <path d="M15 24l6-3M39 21l6 3M25 41q5-6 10 0" />
            <path strokeWidth="5" d="M20 30v2m20-2v2" />
            <path stroke="none" fill="#e5faff" d="M45 34q7 11 0 11q-7 0 0-11" />
          </>
        ) : (
          <>
            <path d="M15 28q4 5 9 0M36 28q4 5 9 0" />
            {n === 2 ? (
              <path d="M24 36q6 6 12 0" />
            ) : (
              <>
                <ellipse cx="30" cy="39" rx="3.5" ry="4.5" fill={ink} />
                <path d="M41 16h6l-6 6h6M47 5h9l-8 9h9" strokeWidth="2.2" />
              </>
            )}
          </>
        )}
      </g>
    </svg>
  );
}
export function Avatar({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 48 48" className="avatar" aria-hidden>
      <circle fill={n ? "#ffddcc" : "#e2ddd2"} cx="24" cy="24" r="24" />
      <path
        fill="#42302d"
        d={
          n
            ? "M4 42C12 32 1 4 24 4S37 29 45 42Z"
            : "M10 27Q3 14 11 12Q7 7 17 8Q24 1 32 6Q44 9 38 24L28 33Z"
        }
      />
      <path fill={n ? "#dc7c77" : "#6f8993"} d="M7 48q1-13 17-13t17 13" />
      <rect x="20" y="30" width="8" height="10" rx="4" fill="#e69e77" />
      <path
        fill={n ? "#ffcea6" : "#f0b78b"}
        d="M12 21Q12 10 24 10T36 21Q41 20 37 26L35 27Q32 36 24 36T13 27Q6 22 12 21"
      />
      <path
        fill="#42302d"
        d={
          n
            ? "M10 24Q7 5 24 6T38 25Q33 23 28 12Q24 20 10 24"
            : "M10 24L10 15L20 7Q39 2 37 22L29 14Q24 20 17 19L20 15Q14 20 10 24"
        }
      />
      <g fill="#432620">
        <ellipse cx="18" cy="24" rx="1.35" ry="1.8" />
        <ellipse cx="30" cy="24" rx="1.35" ry="1.8" />
      </g>
      <path
        fill="none"
        stroke="#9a5142"
        strokeLinecap="round"
        strokeWidth="1.4"
        d="M21 29q3 3 6 0"
      />
    </svg>
  );
}
export function Doodle() {
  return (
    <svg className="doodle" viewBox="0 0 72 60" aria-hidden>
      <g
        stroke="#ed6874"
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M24 55C-17 16 7 1 25 25C39 -14 69 10 24 55Z" />
        <path strokeWidth="3" d="M40 50C39 33 49 32 52 41C66 24 75 45 40 50Z" />
      </g>
    </svg>
  );
}
export function Bubbles() {
  return (
    <svg className="bubbles" viewBox="0 0 160 130" aria-hidden>
      <g transform="rotate(13 95 78)">
        <path
          d="M115 101l11 16-26-9C44 115 39 48 96 48C146 48 153 86 115 101"
          fill="#ddcff8"
          stroke="#9271c6"
          strokeWidth="2.6"
        />
        <path
          d="M86 80h.2m11 0h.2m11 0h.2"
          stroke="#9678c8"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
      <g transform="rotate(-12 57 58)">
        <path
          d="M29 78 L20 95 43 87C108 103 126 24 62 19C15 14 -1 56 29 78Z"
          fill="#fffafe"
          stroke="#9574ce"
          strokeWidth="2.8"
        />
        <path fill="#bc95ed" d="M57 70C13 38 53 28 58 47C76 24 97 51 57 70" />
      </g>
      <path
        d="M110 19l4-12 3 12 10 4-10 3-4 11-3-11-10-4zM32 107l3-8 3 8 8 3-8 2-3 8-3-8-7-2Z"
        fill="#bf9cef"
      />
      <path
        d="M135 39l7-5m-5 15l10-1M13 24l-5-7m14 2-1-9"
        stroke="#af8fe3"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
