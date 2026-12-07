import { motion } from "motion/react";
import { LOGIN_ASSETS } from "@/data/assets.js";

const fadeInLate = { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: 0.35, duration: 0.3 } };

// Lớp "Đang đăng nhập…": logo ở giữa (layoutId="logo", bay từ thẻ đăng nhập tới đây), vòng quay quanh logo.
// flight: chuyển động bay của logo, dùng chung với logo hạ cánh trong Root.
export default function SigningIn({ flight }) {
  return (
    <>
      <div className="relative grid size-[160px] place-items-center">
        <motion.svg
          viewBox="0 0 160 160"
          aria-hidden="true"
          className="absolute inset-0 animate-spin [animation-duration:1.4s] motion-reduce:animate-none"
          {...fadeInLate}
        >
          <circle cx="80" cy="80" r="74" fill="none" stroke="rgb(255 255 255 / 0.25)" strokeWidth="3" />
          <circle
            cx="80"
            cy="80"
            r="74"
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="110 355"
          />
        </motion.svg>
        <motion.img
          layoutId="logo"
          transition={flight}
          src={LOGIN_ASSETS.logo}
          alt=""
          width="512"
          height="512"
          className="size-[104px] drop-shadow-[0_6px_16px_rgb(80_0_0_/_0.35)]"
        />
      </div>
      <motion.p
        role="status"
        {...fadeInLate}
        className="absolute top-[calc(50%+96px)] text-[15px] font-semibold text-white [text-shadow:0_1px_2px_rgb(0_0_0_/_0.35)]"
      >
        Đang đăng nhập…
      </motion.p>
    </>
  );
}
