import { useRef, useEffect } from 'react';
import PropTypes from 'prop-types';

/**
 * Traces an organic 2-lobe indented apple silhouette path with top stem notch and bottom indent.
 * Centered around (cx, cy) with radius r.
 */
function traceApplePath(ctx, cx, cy, r) {
  ctx.beginPath();
  // Start at top stem indentation
  ctx.moveTo(cx, cy - r * 0.55);
  // Left shoulder lobe
  ctx.bezierCurveTo(cx - r * 0.45, cy - r * 0.95, cx - r * 1.05, cy - r * 0.6, cx - r * 0.95, cy + r * 0.1);
  // Left body down to bottom-left lobe
  ctx.bezierCurveTo(cx - r * 0.9, cy + r * 0.65, cx - r * 0.5, cy + r * 0.95, cx - r * 0.15, cy + r * 0.85);
  // Bottom indentation (calyx)
  ctx.lineTo(cx, cy + r * 0.75);
  // Bottom-right lobe
  ctx.lineTo(cx + r * 0.15, cy + r * 0.85);
  // Right body up to right shoulder lobe
  ctx.bezierCurveTo(cx + r * 0.5, cy + r * 0.95, cx + r * 0.9, cy + r * 0.65, cx + r * 0.95, cy + r * 0.1);
  // Right shoulder lobe back to top stem indentation
  ctx.bezierCurveTo(cx + r * 1.05, cy - r * 0.6, cx + r * 0.45, cy - r * 0.95, cx, cy - r * 0.55);
  ctx.closePath();
}

/**
 * Draws an organic tapered leaf with a curved spine.
 */
function drawLeaf(ctx, startX, startY, tipX, tipY, color, width) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.quadraticCurveTo((startX + tipX) / 2 + width, (startY + tipY) / 2 - width, tipX, tipY);
  ctx.quadraticCurveTo((startX + tipX) / 2 - width, (startY + tipY) / 2 + width, startX, startY);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws an animated 4-point sparkle star.
 */
function drawSparkle(ctx, x, y, size, angle) {
  if (size <= 0.8) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(0, 0, size * 0.3, 0);
  ctx.quadraticCurveTo(0, 0, 0, size);
  ctx.quadraticCurveTo(0, 0, -size * 0.3, 0);
  ctx.quadraticCurveTo(0, 0, 0, -size);
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Resolves burst particle colors based on apple collectible type.
 */
function getParticleColors(type) {
  switch (type) {
    case 'golden':
      return { main: '#facc15', sparkle: '#fef08a' };
    case 'mega':
      return { main: '#d946ef', sparkle: '#f5d0fe' };
    case 'time':
      return { main: '#06b6d4', sparkle: '#cffafe' };
    case 'mystery':
      return { main: '#8b5cf6', sparkle: '#ede9fe' };
    case 'normal':
    default:
      return { main: '#ef4444', sparkle: '#fca5a5' };
  }
}

/**
 * Draws Pip's cute signature apple-leaf sprout antenna emerging from the crown of the head.
 * Includes natural subtle wind sway animation and playful spring excitement dynamics.
 */
function drawPipSprout(ctx, R, timeSec = 0, excitement = 0) {
  ctx.save();
  // Excitement dynamically amplifies both frequency and amplitude for joyful springiness
  const freq = 3.5 + excitement * 6;
  const amp = 0.08 + excitement * 0.14;
  const sway = Math.sin(timeSec * freq) * amp;

  // Stem origin on head crown (tucked safely inside the head contour)
  const stemBaseX = -R * 0.15;
  const stemBaseY = -R * 0.12;
  const stemMidX = -R * 0.38 + sway * R * 0.5;
  const stemMidY = -R * 0.65;
  const stemTipX = -R * 0.5 + sway * R * 1.0;
  const stemTipY = -R * 1.12;

  // 1. Curved Woody Stem
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = Math.max(1.8, R * 0.12);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(stemBaseX, stemBaseY);
  ctx.quadraticCurveTo(stemMidX, stemMidY, stemTipX, stemTipY);
  ctx.stroke();

  // Stem light highlight
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = Math.max(0.8, R * 0.05);
  ctx.beginPath();
  ctx.moveTo(stemBaseX, stemBaseY);
  ctx.quadraticCurveTo(stemMidX, stemMidY, stemTipX, stemTipY);
  ctx.stroke();

  // 2. Leaf branching from stem tip
  const leafTipX = stemTipX + R * 0.42 + sway * R * 0.4;
  const leafTipY = stemTipY - R * 0.35;
  const leafWidth = R * 0.22;

  // Leaf gradient
  const leafGrad = ctx.createLinearGradient(stemTipX, stemTipY, leafTipX, leafTipY);
  leafGrad.addColorStop(0, '#65a30d');
  leafGrad.addColorStop(0.5, '#84cc16');
  leafGrad.addColorStop(1, '#bef264');

  ctx.fillStyle = leafGrad;
  ctx.beginPath();
  ctx.moveTo(stemTipX, stemTipY);
  ctx.quadraticCurveTo(
    (stemTipX + leafTipX) / 2 + leafWidth,
    (stemTipY + leafTipY) / 2 - leafWidth * 0.8,
    leafTipX,
    leafTipY
  );
  ctx.quadraticCurveTo(
    (stemTipX + leafTipX) / 2 - leafWidth * 0.8,
    (stemTipY + leafTipY) / 2 + leafWidth,
    stemTipX,
    stemTipY
  );
  ctx.closePath();
  ctx.fill();

  // Delicate leaf central vein
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = Math.max(0.8, R * 0.04);
  ctx.beginPath();
  ctx.moveTo(stemTipX, stemTipY);
  ctx.lineTo(leafTipX, leafTipY);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws Pip's expressive cartoon face: large lively eyes with specular catchlights,
 * soft blush cheeks, natural blinking, happy apple chewing, and context-aware reactions.
 */
function drawPipFace(ctx, R, status, faceState = {}) {
  const isWon = status === 'WON';
  const isFailed = status === 'FAILED';
  const {
    blinkProgress = 0,
    eatActive = false,
    eatProgress = 0,
    appleType = 'normal',
    timeSec = 0,
  } = faceState;

  // 1. Blush Cheeks
  const blushX = R * 0.12;
  const blushY = R * 0.58;
  let blushRx = R * 0.22;
  let blushRy = R * 0.15;
  let blushColor = 'rgba(244, 114, 182, 0.55)';

  if (!isFailed) {
    if (eatActive) {
      if (appleType === 'mega') {
        // Puffed cheeks for Mega Apple
        blushRx = R * 0.32;
        blushRy = R * 0.22;
        blushColor = 'rgba(244, 114, 182, 0.8)';
      } else {
        // Rosy chewing glow
        blushColor = 'rgba(244, 114, 182, 0.72)';
        const chewBob = Math.sin(eatProgress * Math.PI * 4) * (R * 0.03);
        blushRx += chewBob;
      }
    }
  }

  ctx.fillStyle = blushColor;
  ctx.beginPath();
  ctx.ellipse(blushX, -blushY, blushRx, blushRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(blushX, blushY, blushRx, blushRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Eyes
  const eyeX = R * 0.32;
  const eyeY = R * 0.36;
  const eyeR = R * 0.27;

  if (isWon) {
    // Joyful crescent eyes: ^_^
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = Math.max(2, R * 0.12);
    ctx.lineCap = 'round';

    [-eyeY, eyeY].forEach((y) => {
      ctx.beginPath();
      ctx.arc(eyeX, y + eyeR * 0.1, eyeR * 0.75, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    });

    // Celebration Sparkle Stars near eye corners
    const spSize = Math.max(0, Math.sin(timeSec * 5)) * (R * 0.16);
    drawSparkle(ctx, eyeX + eyeR * 0.85, -eyeY - eyeR * 0.45, spSize, timeSec * 2);
    drawSparkle(ctx, eyeX + eyeR * 0.85, eyeY + eyeR * 0.45, spSize, -timeSec * 2);

    // Happy open mouth with pink tongue
    ctx.fillStyle = '#052e16';
    ctx.beginPath();
    ctx.arc(R * 0.62, 0, R * 0.26, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.closePath();
    ctx.fill();

    // Rosy pink tongue inside mouth
    ctx.save();
    ctx.beginPath();
    ctx.arc(R * 0.62, 0, R * 0.26, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(R * 0.72, 0, R * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (isFailed) {
    // Dazed / defeated cartoon 'X' eyes (strictly preserved)
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = Math.max(2, R * 0.11);
    ctx.lineCap = 'round';

    const d = eyeR * 0.55;
    [-eyeY, eyeY].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(eyeX - d, y - d);
      ctx.lineTo(eyeX + d, y + d);
      ctx.moveTo(eyeX + d, y - d);
      ctx.lineTo(eyeX - d, y + d);
      ctx.stroke();
    });

    // Wobbly dazed mouth
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = Math.max(1.8, R * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(R * 0.52, -R * 0.14);
    ctx.lineTo(R * 0.64, -R * 0.05);
    ctx.lineTo(R * 0.54, R * 0.05);
    ctx.lineTo(R * 0.66, R * 0.14);
    ctx.stroke();
  } else {
    // Normal / Eating / Blinking expressive cartoon eyes
    const isBlinking = blinkProgress > 0;
    const eyeScaleY = isBlinking ? Math.max(0.08, 1 - Math.sin(blinkProgress * Math.PI)) : 1.0;
    const isFullyClosed = isBlinking && eyeScaleY < 0.22;

    const isCuriousMystery = eatActive && appleType === 'mystery' && eatProgress < 0.45;
    const isSatisfiedCrescent = eatActive && (eatProgress > 0.15 && eatProgress < 0.85) && appleType !== 'mystery';

    if (isFullyClosed) {
      // Natural blink slit: cute closed arc
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = Math.max(1.8, R * 0.1);
      ctx.lineCap = 'round';
      [-eyeY, eyeY].forEach((y) => {
        ctx.beginPath();
        ctx.arc(eyeX, y, eyeR * 0.8, -Math.PI * 0.2, Math.PI * 0.2);
        ctx.stroke();
      });
    } else if (isSatisfiedCrescent && !isBlinking) {
      // Satisfied happy chewing crescents: ^_^
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = Math.max(2, R * 0.11);
      ctx.lineCap = 'round';
      [-eyeY, eyeY].forEach((y) => {
        ctx.beginPath();
        ctx.arc(eyeX, y + eyeR * 0.08, eyeR * 0.72, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      });
    } else {
      // Normal / Wide / Blinking eyes
      [-eyeY, eyeY].forEach((y) => {
        // White sclera
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(eyeX, y, eyeR * 1.05, eyeR * 0.95 * eyeScaleY, 0, 0, Math.PI * 2);
        ctx.fill();

        // Outer iris outline
        ctx.strokeStyle = 'rgba(21, 128, 61, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Pupil (looking forward +X)
        const pupilX = eyeX + (isCuriousMystery ? eyeR * 0.1 : eyeR * 0.3);
        const pupilY = y + (y > 0 ? -eyeR * 0.05 : eyeR * 0.05);
        let pupilR = isCuriousMystery ? eyeR * 0.72 : eyeR * 0.56;
        pupilR *= Math.min(1.0, eyeScaleY * 1.3);

        ctx.fillStyle = '#052e16';
        ctx.beginPath();
        ctx.arc(pupilX, pupilY, pupilR, 0, Math.PI * 2);
        ctx.fill();

        // Golden Apple Sparkle or Normal Specular Glint
        if (eatActive && appleType === 'golden') {
          // Sparkling golden catchlight
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(pupilX - pupilR * 0.3, pupilY - pupilR * 0.3, pupilR * 0.45, 0, Math.PI * 2);
          ctx.fill();

          const starS = Math.max(0, Math.sin(timeSec * 6)) * (pupilR * 0.6);
          drawSparkle(ctx, pupilX - pupilR * 0.2, pupilY - pupilR * 0.2, starS, 0);
        } else if (eatActive && appleType === 'time') {
          // Cyan speed gleam
          ctx.fillStyle = '#67e8f9';
          ctx.beginPath();
          ctx.arc(pupilX - pupilR * 0.32, pupilY - pupilR * 0.32, pupilR * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Primary Specular Glint (catchlight)
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(pupilX - pupilR * 0.32, pupilY - pupilR * 0.32, pupilR * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }

        // Secondary subtle mini reflection dot
        if (eyeScaleY > 0.4) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(pupilX + pupilR * 0.32, pupilY + pupilR * 0.32, pupilR * 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // Mouth: Chewing chomping animation vs cute curved smile
    if (eatActive) {
      const chewPhase = Math.sin(eatProgress * Math.PI * 4); // 2 chew cycles
      if (chewPhase > 0.18) {
        // Open chewing mouth with tongue
        const openW = R * 0.22 * Math.min(1.0, chewPhase * 1.2);
        const openH = R * 0.16 * Math.min(1.0, chewPhase * 1.2);

        ctx.fillStyle = '#052e16';
        ctx.beginPath();
        ctx.ellipse(R * 0.62, 0, openW, openH, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pink tongue
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.ellipse(R * 0.64, 0, openW * 0.55, openH * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Closed chewing smile
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = Math.max(1.8, R * 0.09);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(R * 0.58, -R * 0.14);
        ctx.quadraticCurveTo(R * 0.7, 0, R * 0.58, R * 0.14);
        ctx.stroke();
      }
    } else {
      // Normal cute curved smile on snout
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = Math.max(1.8, R * 0.09);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(R * 0.58, -R * 0.16);
      ctx.quadraticCurveTo(R * 0.72, 0, R * 0.58, R * 0.16);
      ctx.stroke();
    }
  }
}

/**
 * Draws Pip's entire head with directional orientation, 3D spherical radial gradient,
 * specular gloss highlight, sprout antenna, and facial features.
 * Supports smooth visual head angle, squash/stretch scaling, dynamic faceState, and sprout excitement.
 */
function drawPipHead(
  ctx,
  cx,
  cy,
  headRadius,
  directionOrAngle,
  status,
  timeSec,
  scaleX = 1,
  scaleY = 1,
  faceState = {},
  excitement = 0
) {
  const R = headRadius;

  // Calculate direction rotation angle (supports number in radians or direction string)
  let headAngle = 0;
  if (typeof directionOrAngle === 'number') {
    headAngle = directionOrAngle;
  } else if (directionOrAngle === 'DOWN') {
    headAngle = Math.PI / 2;
  } else if (directionOrAngle === 'LEFT') {
    headAngle = Math.PI;
  } else if (directionOrAngle === 'UP') {
    headAngle = -Math.PI / 2;
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(headAngle);
  if (scaleX !== 1 || scaleY !== 1) {
    ctx.scale(scaleX, scaleY);
  }

  // Golden Apple Aura Glow (gentle warm shimmer during golden reaction)
  if (faceState.eatActive && faceState.appleType === 'golden') {
    ctx.save();
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 14 * (1 - (faceState.eatProgress || 0));
    ctx.strokeStyle = `rgba(254, 240, 138, ${0.45 * (1 - (faceState.eatProgress || 0))})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(R * 0.06, 0, R * 1.15, R * 1.05, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 1. Apple-Leaf Sprout on Head (drawn from crown underneath head disc)
  drawPipSprout(ctx, R, timeSec, excitement);

  // 2. Head Body Silhouette with 3D Spherical Radial Gradient
  const headGrad = ctx.createRadialGradient(
    -R * 0.2, -R * 0.2, R * 0.1,
    R * 0.05, 0, R * 1.15
  );
  headGrad.addColorStop(0, '#a7f3d0');   // luminous mint gloss highlight
  headGrad.addColorStop(0.35, '#4ade80'); // vibrant fresh green
  headGrad.addColorStop(0.7, '#22c55e');  // classic apple worm green
  headGrad.addColorStop(1, '#15803d');    // rich underside volumetric shadow

  ctx.fillStyle = headGrad;
  ctx.beginPath();
  // Slightly chubby forward-extended organic head shape
  ctx.ellipse(R * 0.06, 0, R * 1.06, R * 0.98, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle volumetric outline
  ctx.strokeStyle = '#166534';
  ctx.lineWidth = Math.max(1, R * 0.06);
  ctx.stroke();

  // 3. Specular Gloss Highlight (upper forehead reflection)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-R * 0.15, -R * 0.32, R * 0.34, R * 0.15, -Math.PI / 5, 0, Math.PI * 2);
  ctx.fill();

  // 4. Facial Features (Eyes, Blush, Smile, Blinking, Eating)
  drawPipFace(ctx, R, status, faceState);

  ctx.restore();
}

/**
 * Draws a 3D volumetric worm body segment with alternating vibrant tones,
 * underbelly shadow, and upper specular gloss highlight.
 */
function drawPipBodySegment(ctx, cx, cy, radius, segIndex, isTail) {
  ctx.save();
  const isAlt = segIndex % 2 === 0;

  // 1. Underbelly volumetric drop shadow
  ctx.fillStyle = 'rgba(5, 46, 22, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx + radius * 0.08, cy + radius * 0.22, radius * 0.88, radius * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. 3D Spherical Radial Gradient
  const grad = ctx.createRadialGradient(
    cx - radius * 0.3, cy - radius * 0.3, radius * 0.08,
    cx, cy, radius * 1.05
  );

  if (isAlt) {
    grad.addColorStop(0, '#a7f3d0');   // vibrant light mint
    grad.addColorStop(0.35, '#4ade80'); // bright lime green
    grad.addColorStop(0.75, '#22c55e'); // rich apple green
    grad.addColorStop(1, '#15803d');    // deep shadow green
  } else {
    grad.addColorStop(0, '#86efac');   // lime highlight
    grad.addColorStop(0.35, '#22c55e'); // vibrant green
    grad.addColorStop(0.75, '#16a34a'); // deep emerald
    grad.addColorStop(1, '#14532d');    // deep forest green
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // Subtle edge stroke for crispness
  ctx.strokeStyle = isAlt ? '#166534' : '#14532d';
  ctx.lineWidth = Math.max(0.8, radius * 0.05);
  ctx.stroke();

  // 3. Specular Gloss Highlight (upper shoulder reflection)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.ellipse(
    cx - radius * 0.32,
    cy - radius * 0.32,
    radius * 0.28,
    radius * 0.14,
    -Math.PI / 4,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // 4. If Tail: rounded dome tip accent
  if (isTail) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws a smooth tangent capsule bridge between two adjacent body segments,
 * creating an organic, continuous caterpillar/worm silhouette.
 */
function drawPipBodyBridge(ctx, x1, y1, r1, x2, y2, r2, segIndex) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.5) return;

  const ux = dx / dist;
  const uy = dy / dist;
  // Perpendicular normal vector
  const nx = -uy;
  const ny = ux;

  // Tangent bridge half-widths (slight inset so the round segment contours remain defined)
  const w1 = r1 * 0.88;
  const w2 = r2 * 0.88;

  // 4 corners of the capsule hull
  const p1a = { x: x1 + nx * w1, y: y1 + ny * w1 };
  const p2a = { x: x2 + nx * w2, y: y2 + ny * w2 };
  const p2b = { x: x2 - nx * w2, y: y2 - ny * w2 };
  const p1b = { x: x1 - nx * w1, y: y1 - ny * w1 };

  // Shading gradient across bridge width (light source from upper-left)
  const startPt = ny <= 0 ? p1a : p1b;
  const endPt = ny <= 0 ? p1b : p1a;

  const bridgeGrad = ctx.createLinearGradient(startPt.x, startPt.y, endPt.x, endPt.y);
  const isAlt = segIndex % 2 === 0;
  if (isAlt) {
    bridgeGrad.addColorStop(0, '#86efac');
    bridgeGrad.addColorStop(0.35, '#4ade80');
    bridgeGrad.addColorStop(0.75, '#22c55e');
    bridgeGrad.addColorStop(1, '#15803d');
  } else {
    bridgeGrad.addColorStop(0, '#4ade80');
    bridgeGrad.addColorStop(0.35, '#22c55e');
    bridgeGrad.addColorStop(0.75, '#16a34a');
    bridgeGrad.addColorStop(1, '#14532d');
  }

  ctx.save();
  ctx.fillStyle = bridgeGrad;
  ctx.beginPath();
  ctx.moveTo(p1a.x, p1a.y);
  ctx.lineTo(p2a.x, p2a.y);
  ctx.lineTo(p2b.x, p2b.y);
  ctx.lineTo(p1b.x, p1b.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws the high-visibility animated Hint Path overlay on the game board.
 * Traces recommended steps starting from the worm's head position, displaying:
 * - Pulsing golden/amber tile highlights with smooth rounded borders
 * - Directional chevrons pointing in the suggested direction of movement
 * - Numbered step sequence badges (1, 2, 3...)
 * - Animated connecting dashed guideline along the path
 * - Ambient golden glow sparkles
 */
function drawHintPathOverlay(ctx, cellSize, head, hintMoves, cols, rows, timeSec) {
  if (!head || !hintMoves || !Array.isArray(hintMoves) || hintMoves.length === 0) return;

  const pathTiles = [];
  let curX = head.x;
  let curY = head.y;

  for (let i = 0; i < hintMoves.length; i++) {
    const dir = hintMoves[i];
    let dx = 0;
    let dy = 0;
    if (dir === 'UP') dy = -1;
    else if (dir === 'DOWN') dy = 1;
    else if (dir === 'LEFT') dx = -1;
    else if (dir === 'RIGHT') dx = 1;
    else continue;

    curX += dx;
    curY += dy;

    if (curX < 0 || curX >= cols || curY < 0 || curY >= rows) {
      break;
    }

    pathTiles.push({
      step: i + 1,
      direction: dir,
      x: curX,
      y: curY,
      pixelX: curX * cellSize + cellSize / 2,
      pixelY: curY * cellSize + cellSize / 2,
    });
  }

  if (pathTiles.length === 0) return;

  ctx.save();

  // 1. Draw glowing connecting dashed guideline between path steps
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = Math.max(2, cellSize * 0.08);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([Math.max(4, cellSize * 0.15), Math.max(3, cellSize * 0.12)]);
  ctx.lineDashOffset = -timeSec * 25; // Animated forward marching dash

  ctx.beginPath();
  const startX = head.x * cellSize + cellSize / 2;
  const startY = head.y * cellSize + cellSize / 2;
  ctx.moveTo(startX, startY);
  for (let i = 0; i < pathTiles.length; i++) {
    ctx.lineTo(pathTiles[i].pixelX, pathTiles[i].pixelY);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // 2. Render each hint tile
  for (let i = 0; i < pathTiles.length; i++) {
    const tile = pathTiles[i];
    const tx = tile.x * cellSize;
    const ty = tile.y * cellSize;
    const cx = tile.pixelX;
    const cy = tile.pixelY;

    // Pulsing animation with progressive phase delay per step
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5 + i * 0.9);

    // Tile Glowing Aura & Background Fill
    ctx.save();
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 10 + pulse * 8;

    // Rounded tile fill
    ctx.fillStyle = `rgba(245, 158, 11, ${0.22 + pulse * 0.16})`;
    ctx.strokeStyle = `rgba(254, 240, 138, ${0.7 + pulse * 0.3})`;
    ctx.lineWidth = Math.max(1.8, cellSize * 0.06);

    const pad = Math.max(2, cellSize * 0.08);
    const rSize = cellSize - pad * 2;
    const cornerR = Math.max(4, cellSize * 0.18);

    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(tx + pad, ty + pad, rSize, rSize, cornerR);
    } else {
      ctx.rect(tx + pad, ty + pad, rSize, rSize);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Directional chevron pointing in suggested movement direction
    ctx.save();
    ctx.translate(cx, cy);

    let chevronAngle = 0;
    if (tile.direction === 'DOWN') chevronAngle = Math.PI / 2;
    else if (tile.direction === 'LEFT') chevronAngle = Math.PI;
    else if (tile.direction === 'UP') chevronAngle = -Math.PI / 2;
    ctx.rotate(chevronAngle);

    // Chevron bobbing along its pointing vector
    const chevronBob = Math.sin(timeSec * 6 + i) * (cellSize * 0.08);
    const chevSize = cellSize * 0.28;

    // Draw solid directional arrow / chevron
    ctx.beginPath();
    ctx.moveTo(chevSize * 0.7 + chevronBob, 0);
    ctx.lineTo(-chevSize * 0.4 + chevronBob, -chevSize * 0.55);
    ctx.lineTo(-chevSize * 0.15 + chevronBob, 0);
    ctx.lineTo(-chevSize * 0.4 + chevronBob, chevSize * 0.55);
    ctx.closePath();

    ctx.fillStyle = '#fef08a';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 4;
    ctx.fill();

    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // Step order badge pill (e.g. "1", "2", "3") in top-left corner of tile
    const badgeR = Math.max(7, cellSize * 0.18);
    const badgeX = tx + pad + badgeR + 1;
    const badgeY = ty + pad + badgeR + 1;

    ctx.save();
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 3;
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(9, Math.round(badgeR * 1.2))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(tile.step), badgeX, badgeY + 0.5);
    ctx.restore();

    // Occasional subtle sparkle star
    if (pulse > 0.75) {
      drawSparkle(ctx, cx + (cellSize * 0.25), cy - (cellSize * 0.25), cellSize * 0.12, timeSec * 3 + i);
    }
  }

  ctx.restore();
}

/**
 * Responsive HTML5 Canvas renderer for the Apple Worm grid.
 * Features Retina resolution scaling, textured obstacles, expressive worm facial
 * direction, swirling portal animations, organic animated floating apples, and particle bursts.
 */
export function GameCanvas({ engine, onMove, onCellClick, hintMoves = null, boosterTrigger = 0 }) {
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const particlesRef = useRef([]);
  const floatingTextsRef = useRef([]);
  const prevApplesRef = useRef(null);
  const prevStatusRef = useRef(engine?.status || 'PLAYING');
  const prevKeysRef = useRef(engine?.collectedKeys?.size || 0);
  const prevPitsRef = useRef(engine?.filledPits?.size || 0);
  const shakeTimerRef = useRef(0);
  const shakeIntensityRef = useRef(0);
  const victoryTimerRef = useRef(0);
  const lastTimeRef = useRef(0);
  const lastCellSizeRef = useRef(32);

  // Hint overlay & Booster animation synchronization refs
  const hintMovesRef = useRef(hintMoves);
  useEffect(() => {
    hintMovesRef.current = hintMoves;
  }, [hintMoves]);
  const prevBoosterTriggerRef = useRef(boosterTrigger);

  // Stage 3B: Smooth movement animation refs (tracked in normalized grid coordinates)
  const visualWormRef = useRef(null);   // Array of { gx, gy }
  const fromWormRef = useRef(null);     // Array of { gx, gy } (stride starting positions)
  const targetWormRef = useRef(null);   // Array of { gx, gy } (stride target positions)
  const animTimerRef = useRef(0);       // Current elapsed time of step animation in ms
  const animDurationRef = useRef(110);  // Step animation duration in ms (110ms normal, 85ms rapid)
  const isMovingRef = useRef(false);    // Whether a step tween is active
  const prevMovesRef = useRef(-1);      // Last observed engine.moves
  const visualAngleRef = useRef(0);     // Current smoothed head angle in radians
  const targetAngleRef = useRef(0);     // Target head angle in radians
  const prevDirectionRef = useRef(null);
  const prevLevelNumRef = useRef(null);

  // Stage 3C: Pip personality animation refs (idle breathing, blinking, eating reactions, sprout dynamics)
  const idleTimerRef = useRef(0);
  const blinkTimerRef = useRef(0);
  const nextBlinkTimeRef = useRef(3500);
  const isBlinkingRef = useRef(false);
  const blinkElapsedRef = useRef(0);
  const eatReactionRef = useRef({ active: false, timer: 0, duration: 400, type: 'normal' });
  const sproutExcitementRef = useRef(0);

  // Touch & Swipe gesture tracking refs
  const touchStartRef = useRef({ x: 0, y: 0, time: 0 });
  const isSwipingRef = useRef(false);
  const lastSwipeTimeRef = useRef(0);

  // Trigger on-canvas floating booster animation and celebratory golden sparkle particles
  useEffect(() => {
    if (boosterTrigger > 0 && boosterTrigger !== prevBoosterTriggerRef.current) {
      prevBoosterTriggerRef.current = boosterTrigger;
      const head = engine?.worm?.[0];
      if (head) {
        const cellSize = lastCellSizeRef.current || 32;
        const hx = head.x * cellSize + cellSize / 2;
        const hy = head.y * cellSize + cellSize / 2;
        floatingTextsRef.current.push({
          text: '⚡ +5 MOVES!',
          x: hx,
          y: hy,
          color: '#facc15',
          age: 0,
          maxLife: 1300,
        });
        for (let i = 0; i < 14; i++) {
          const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.3;
          const spd = (cellSize * 0.08) * (0.8 + Math.random() * 0.6);
          particlesRef.current.push({
            x: hx,
            y: hy,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            size: cellSize * 0.09,
            color: '#facc15',
            sparkleColor: '#ffffff',
            maxLife: 520,
            age: 0,
          });
        }
      }
    }
  }, [boosterTrigger, engine]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !engine) return;

    const ctx = canvas.getContext('2d');
    let portalAngle = 0;

    // Reset tracking on engine mount/switch
    prevApplesRef.current = engine.apples
      ? engine.apples.map((a) => ({ x: a.x, y: a.y, type: a.type || 'normal' }))
      : [];
    prevStatusRef.current = engine.status || 'PLAYING';
    prevKeysRef.current = engine.collectedKeys?.size || 0;
    prevPitsRef.current = engine.filledPits?.size || 0;
    shakeTimerRef.current = 0;
    victoryTimerRef.current = 0;
    floatingTextsRef.current = [];
    visualWormRef.current = null;
    fromWormRef.current = null;
    targetWormRef.current = null;
    isMovingRef.current = false;
    animTimerRef.current = 0;
    prevMovesRef.current = -1;
    prevLevelNumRef.current = null;
    prevDirectionRef.current = null;
    idleTimerRef.current = 0;
    blinkTimerRef.current = 0;
    nextBlinkTimeRef.current = 3500;
    isBlinkingRef.current = false;
    blinkElapsedRef.current = 0;
    eatReactionRef.current = { active: false, timer: 0, duration: 400, type: 'normal' };
    sproutExcitementRef.current = 0;

    const render = () => {
      const { cols, rows, worm, direction, apples, stones, keys, obstacles, portal, filledPits } = engine;

      const now = performance.now();
      const dt = Math.min(50, Math.max(1, now - (lastTimeRef.current || now)));
      lastTimeRef.current = now;
      const timeSec = now / 1000;

      // 1. Calculate responsive cell size based on container dimensions
      const containerWidth = canvas.parentElement?.clientWidth || window.innerWidth || 400;
      const isMobileScreen = window.innerWidth <= 600 || window.innerHeight <= 700;
      const maxAvailableHeight = isMobileScreen
        ? Math.min(window.innerHeight * 0.44, 380)
        : window.innerHeight * 0.55;

      const horizontalPadding = isMobileScreen ? 8 : 16;
      const rawCellWidth = Math.floor((containerWidth - horizontalPadding) / cols);
      const rawCellHeight = Math.floor((maxAvailableHeight - 12) / rows);
      const minCell = cols > 14 ? 18 : 20;
      const cellSize = Math.max(minCell, Math.min(rawCellWidth, rawCellHeight, 46));
      lastCellSizeRef.current = cellSize;

      const dpr = window.devicePixelRatio || 1;
      const displayWidth = cols * cellSize;
      const displayHeight = rows * cellSize;

      if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
        canvas.width = displayWidth * dpr;
        canvas.height = displayHeight * dpr;
        canvas.style.width = `${displayWidth}px`;
        canvas.style.height = `${displayHeight}px`;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // State change detection: Screen shake on failure/hazard collision
      if (engine.status === 'FAILED' && prevStatusRef.current !== 'FAILED') {
        shakeTimerRef.current = 320;
        shakeIntensityRef.current = 6.5;

        // Spawn hazard impact particles at head position
        const failHead = worm[0];
        if (failHead) {
          const impactX = failHead.x * cellSize + cellSize / 2;
          const impactY = failHead.y * cellSize + cellSize / 2;
          const isSpike = engine.failureReason === 'HIT_SPIKE';
          for (let i = 0; i < 10; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = (cellSize * 0.05) * (0.8 + Math.random());
            particlesRef.current.push({
              x: impactX,
              y: impactY,
              vx: Math.cos(angle) * spd,
              vy: Math.sin(angle) * spd,
              size: cellSize * 0.08,
              color: isSpike ? '#ef4444' : '#f97316',
              sparkleColor: '#fef08a',
              maxLife: 380,
              age: 0,
            });
          }
        }
      }
      if (engine.status === 'WON' && prevStatusRef.current !== 'WON') {
        victoryTimerRef.current = 0;
      }
      prevStatusRef.current = engine.status;

      // Apply screen shake translation
      if (shakeTimerRef.current > 0) {
        shakeTimerRef.current -= dt;
        const progress = Math.max(0, shakeTimerRef.current / 320);
        const curIntensity = shakeIntensityRef.current * progress;
        const shakeX = (Math.random() - 0.5) * curIntensity * 2;
        const shakeY = (Math.random() - 0.5) * curIntensity * 2;
        ctx.translate(shakeX, shakeY);
      }

      // Background grid
      ctx.fillStyle = '#0f141c';
      ctx.fillRect(0, 0, displayWidth, displayHeight);

      // Subtle checkered tile pattern
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#141a24' : '#111720';
          ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
        }
      }

      // Draw Moving Block Patrol Tracks
      obstacles.forEach((obs) => {
        if (obs.type === 'moving_block' && obs.range && obs.axis) {
          ctx.save();
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);

          const startX = obs.x * cellSize + cellSize / 2;
          const startY = obs.y * cellSize + cellSize / 2;
          const endX = (obs.axis === 'horizontal' ? obs.x + obs.range : obs.x) * cellSize + cellSize / 2;
          const endY = (obs.axis === 'vertical' ? obs.y + obs.range : obs.y) * cellSize + cellSize / 2;

          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.stroke();

          ctx.fillStyle = 'rgba(245, 158, 11, 0.4)';
          ctx.beginPath();
          ctx.arc(startX, startY, 2.5, 0, Math.PI * 2);
          ctx.arc(endX, endY, 2.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      });

      // Draw Obstacles (Walls, Spikes, Pits, Gates, Moving Blocks)
      obstacles.forEach((obs) => {
        const obsPos = obs.type === 'moving_block'
          ? (engine.getMovingBlockPosition ? engine.getMovingBlockPosition(obs, engine.moves) : { x: obs.x, y: obs.y })
          : { x: obs.x, y: obs.y };
        const x = obsPos.x * cellSize;
        const y = obsPos.y * cellSize;
        const isFilledPit = obs.type === 'pit' && filledPits.has(`${obs.x},${obs.y}`);

        if (obs.type === 'wall') {
          // Beveled stone brick
          ctx.fillStyle = '#334155';
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);

          // Top/Left highlight
          ctx.fillStyle = '#475569';
          ctx.fillRect(x + 1, y + 1, cellSize - 2, 3);
          ctx.fillRect(x + 1, y + 1, 3, cellSize - 2);

          // Bottom/Right shadow
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x + 1, y + cellSize - 4, cellSize - 2, 3);
          ctx.fillRect(x + cellSize - 4, y + 1, 3, cellSize - 2);
        } else if (obs.type === 'moving_block') {
          // Dynamic Patrolling Industrial Hazard Block
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);

          // Metallic body
          ctx.fillStyle = '#334155';
          ctx.fillRect(x + 3, y + 3, cellSize - 6, cellSize - 6);

          // Amber hazard warning border
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

          // Direction chevron / axis symbol
          ctx.fillStyle = '#fbbf24';
          ctx.font = `bold ${Math.floor(cellSize * 0.42)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const symbol = obs.axis === 'horizontal' ? '◄►' : '▲▼';
          ctx.fillText(symbol, x + cellSize / 2, y + cellSize / 2);
        } else if (obs.type === 'spike') {
          // Hazardous red spikes
          ctx.fillStyle = '#dc2626';
          const half = cellSize / 2;
          ctx.beginPath();
          ctx.moveTo(x + half, y + 4);
          ctx.lineTo(x + cellSize - 3, y + cellSize - 2);
          ctx.lineTo(x + 3, y + cellSize - 2);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(x + half, y + 6);
          ctx.lineTo(x + half + 4, y + cellSize - 4);
          ctx.lineTo(x + half - 4, y + cellSize - 4);
          ctx.closePath();
          ctx.fill();
        } else if (obs.type === 'pit') {
          if (isFilledPit) {
            // Filled pit bridged by stone: textured solid cobblestone platform
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.arc(x + cellSize / 2, y + cellSize / 2, cellSize * 0.38, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.arc(x + cellSize / 2 - 2, y + cellSize / 2 - 2, cellSize * 0.22, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 4, y + 4, cellSize - 8, cellSize - 8);
          } else {
            // Deep perilous abyss with animated danger warning perimeter
            const pulse = (Math.sin(timeSec * 3 + obs.x) + 1) / 2;
            ctx.fillStyle = '#030712';
            ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
            ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + pulse * 0.5})`;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

            // Void swirl vortex
            ctx.strokeStyle = 'rgba(153, 27, 27, 0.4)';
            ctx.beginPath();
            ctx.arc(x + cellSize / 2, y + cellSize / 2, cellSize * 0.25, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (obs.type === 'gate') {
          const isOpen = engine.collectedKeys.has(obs.keyId);
          if (isOpen) {
            // Unlocked and opened archway: neon emerald glow with lowered portcullis bars
            ctx.save();
            ctx.fillStyle = '#064e3b';
            ctx.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 3, y + 3, cellSize - 6, cellSize - 6);

            // Open archway indicator
            ctx.fillStyle = '#86efac';
            ctx.font = `bold ${Math.floor(cellSize * 0.38)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🔓', x + cellSize / 2, y + cellSize / 2);
            ctx.restore();
          } else {
            // Closed heavy security gate with vertical iron bars and locked padlock
            ctx.save();
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);

            // Steel gate border
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

            // 3 vertical iron bars
            ctx.fillStyle = '#94a3b8';
            const barW = Math.max(2, cellSize * 0.08);
            ctx.fillRect(x + cellSize * 0.25 - barW / 2, y + 3, barW, cellSize - 6);
            ctx.fillRect(x + cellSize * 0.5 - barW / 2, y + 3, barW, cellSize - 6);
            ctx.fillRect(x + cellSize * 0.75 - barW / 2, y + 3, barW, cellSize - 6);

            // Padlock emblem in center
            ctx.fillStyle = '#ef4444';
            ctx.font = `bold ${Math.floor(cellSize * 0.34)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🔒', x + cellSize / 2, y + cellSize / 2);
            ctx.restore();
          }
        }
      });

      // Draw Stones (Pushable Boulders)
      stones.forEach((stone) => {
        const cx = stone.x * cellSize + cellSize / 2;
        const cy = stone.y * cellSize + cellSize / 2;
        const radius = cellSize * 0.42;

        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(cx - radius * 0.3, cy - radius * 0.3, radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw Animated Keys (Floating bob + Golden Sparkle)
      keys.forEach((key) => {
        const bob = Math.sin(timeSec * 3.5 + key.x * 2) * (cellSize * 0.07);
        const cx = key.x * cellSize + cellSize / 2;
        const cy = key.y * cellSize + cellSize / 2 + bob;

        ctx.save();
        // Golden glow aura
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 8;

        // Key loop / head
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(cx, cy - cellSize * 0.12, cellSize * 0.16, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#854d0e';
        ctx.beginPath();
        ctx.arc(cx, cy - cellSize * 0.12, cellSize * 0.07, 0, Math.PI * 2);
        ctx.fill();

        // Key shaft
        ctx.fillStyle = '#facc15';
        ctx.fillRect(cx - 2, cy - cellSize * 0.04, 4, cellSize * 0.3);

        // Key teeth
        ctx.fillRect(cx + 2, cy + cellSize * 0.08, cellSize * 0.12, 3);
        ctx.fillRect(cx + 2, cy + cellSize * 0.18, cellSize * 0.12, 3);

        // Sparkle star
        const s = Math.max(0, Math.sin(timeSec * 4 + key.x * 3));
        drawSparkle(ctx, cx + cellSize * 0.2, cy - cellSize * 0.2, s * (cellSize * 0.12), 0);
        ctx.restore();
      });

      // Draw Exit Portal with Swirling Vortex
      const portalCx = portal.x * cellSize + cellSize / 2;
      const portalCy = portal.y * cellSize + cellSize / 2;
      const isWon = engine.status === 'WON';

      if (isWon) {
        victoryTimerRef.current += dt;
        portalAngle += 0.22; // High-velocity vortex spin on victory

        // Emit celebration victory confetti stars from portal
        if (Math.random() < 0.65) {
          const confettiColors = ['#facc15', '#38bdf8', '#ec4899', '#22c55e', '#a855f7', '#fb923c'];
          const angle = Math.random() * Math.PI * 2;
          const spd = (cellSize * 0.065) * (0.8 + Math.random() * 1.2);
          particlesRef.current.push({
            x: portalCx,
            y: portalCy,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            size: Math.max(2, cellSize * 0.1 * (0.8 + Math.random() * 0.5)),
            color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
            sparkleColor: '#ffffff',
            maxLife: 550,
            age: 0,
          });
        }
      } else {
        portalAngle += 0.04;
      }

      ctx.save();
      ctx.translate(portalCx, portalCy);
      ctx.rotate(portalAngle);

      const portalRadius = isWon ? cellSize * 0.56 : cellSize * 0.48;
      const portalGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, portalRadius);
      portalGrad.addColorStop(0, '#38bdf8');
      portalGrad.addColorStop(0.5, '#818cf8');
      portalGrad.addColorStop(1, 'transparent');

      ctx.fillStyle = portalGrad;
      ctx.beginPath();
      ctx.arc(0, 0, portalRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isWon ? '#facc15' : '#c084fc';
      ctx.lineWidth = isWon ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, portalRadius * 0.78, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();

      // Detect Collected Apples and Spawn Burst Particles & Floating Text
      const currentApples = apples || [];
      if (prevApplesRef.current !== null) {
        if (engine.moves > 0 || engine.applesEaten > 0) {
          prevApplesRef.current.forEach((prev) => {
            const stillExists = currentApples.some((curr) => curr.x === prev.x && curr.y === prev.y);
            if (!stillExists) {
              const burstX = prev.x * cellSize + cellSize / 2;
              const burstY = prev.y * cellSize + cellSize / 2;
              const colorConfig = getParticleColors(prev.type);

              // 1. Spawn floating score/effect notification text
              const label =
                prev.type === 'golden'
                  ? '+50 ⭐ & 10 🪙'
                  : prev.type === 'mega'
                  ? '+2 Growth 🌟'
                  : prev.type === 'time'
                  ? '+5 Moves ⏱️'
                  : prev.type === 'mystery'
                  ? 'Mystery! ❓'
                  : '+100 🍎';

              floatingTextsRef.current.push({
                text: label,
                x: burstX,
                y: burstY,
                color: colorConfig.main,
                age: 0,
                maxLife: 850,
              });

              // 2. Spawn burst particles
              const count = 8;
              for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
                const speed = (cellSize * 0.045) * (0.8 + Math.random() * 0.8);
                particlesRef.current.push({
                  x: burstX,
                  y: burstY,
                  vx: Math.cos(angle) * speed,
                  vy: Math.sin(angle) * speed,
                  size: Math.max(2, cellSize * 0.09 * (0.8 + Math.random() * 0.5)),
                  color: colorConfig.main,
                  sparkleColor: colorConfig.sparkle,
                  maxLife: 350,
                  age: 0,
                });
              }

              // 3. Trigger Pip's Stage 3C Apple Collection Personality Reaction
              eatReactionRef.current = {
                active: true,
                timer: 0,
                duration: 400,
                type: prev.type || 'normal',
              };
              sproutExcitementRef.current = 1.0;
            }
          });
        }
      }
      prevApplesRef.current = currentApples.map((a) => ({ x: a.x, y: a.y, type: a.type || 'normal' }));

      // Detect Key Collection and Spawn Floating Feedback
      const curKeyCount = engine.collectedKeys ? engine.collectedKeys.size : 0;
      if (curKeyCount > prevKeysRef.current) {
        const head = worm[0];
        if (head) {
          floatingTextsRef.current.push({
            text: '🔑 Key Found! Gate Unlocked',
            x: head.x * cellSize + cellSize / 2,
            y: head.y * cellSize + cellSize / 2,
            color: '#facc15',
            age: 0,
            maxLife: 950,
          });
        }
      }
      prevKeysRef.current = curKeyCount;

      // Detect Pit Bridging and Spawn Floating Feedback
      const curPitCount = engine.filledPits ? engine.filledPits.size : 0;
      if (curPitCount > prevPitsRef.current) {
        const head = worm[0];
        if (head) {
          floatingTextsRef.current.push({
            text: '🪨 Pit Bridged with Stone!',
            x: head.x * cellSize + cellSize / 2,
            y: head.y * cellSize + cellSize / 2,
            color: '#38bdf8',
            age: 0,
            maxLife: 950,
          });
        }
      }
      prevPitsRef.current = curPitCount;

      // Draw Animated Apples (Normal, Golden, Mega, Time, Mystery)
      apples.forEach((apple) => {
        const isGolden = apple.type === 'golden';
        const isMega = apple.type === 'mega';
        const isTime = apple.type === 'time';
        const isMystery = apple.type === 'mystery';
        const appleRadius = isMega ? cellSize * 0.44 : cellSize * 0.36;

        // Subtle floating/bobbing animation with coordinate-based phase shift
        const bobOffset = Math.sin(timeSec * 3 + apple.x * 1.8 + apple.y * 2.4) * (cellSize * 0.06);
        const cx = apple.x * cellSize + cellSize / 2;
        const cy = apple.y * cellSize + cellSize / 2 + bobOffset;

        // 1. Ground Drop Shadow (simulating height perception)
        const floorY = apple.y * cellSize + cellSize * 0.84;
        const shadowScale = Math.max(0.65, Math.min(1.1, 1 - (bobOffset / (cellSize * 0.3))));
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.ellipse(cx, floorY, appleRadius * 0.7 * shadowScale, appleRadius * 0.22 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 2. Animated Pulsing Aura Glow (Golden, Mega, Time, Mystery)
        if (isGolden) {
          const pulse = (Math.sin(timeSec * 3.5 + apple.x) + 1) / 2;
          ctx.save();
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 10 + pulse * 10;
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.4 + pulse * 0.45})`;
          ctx.lineWidth = 1.5 + pulse * 1.0;
          ctx.beginPath();
          ctx.arc(cx, cy, appleRadius * 1.12 + pulse * (cellSize * 0.05), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (isMega) {
          const pulse = (Math.sin(timeSec * 3.2 + apple.x) + 1) / 2;
          ctx.save();
          ctx.shadowColor = '#d946ef';
          ctx.shadowBlur = 12 + pulse * 8;
          ctx.strokeStyle = `rgba(240, 171, 252, ${0.4 + pulse * 0.45})`;
          ctx.lineWidth = 1.8 + pulse * 1.0;
          ctx.beginPath();
          ctx.arc(cx, cy, appleRadius * 1.1 + pulse * (cellSize * 0.04), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (isTime) {
          const pulse = (Math.sin(timeSec * 3.6 + apple.x) + 1) / 2;
          ctx.save();
          ctx.shadowColor = '#06b6d4';
          ctx.shadowBlur = 10 + pulse * 8;
          ctx.strokeStyle = `rgba(103, 232, 249, ${0.35 + pulse * 0.45})`;
          ctx.lineWidth = 1.6 + pulse * 1.0;
          ctx.beginPath();
          ctx.arc(cx, cy, appleRadius * 1.12 + pulse * (cellSize * 0.04), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (isMystery) {
          const pulse = (Math.sin(timeSec * 3.4 + apple.x) + 1) / 2;
          ctx.save();
          ctx.shadowColor = '#8b5cf6';
          ctx.shadowBlur = 12 + pulse * 8;
          ctx.strokeStyle = `rgba(196, 181, 253, ${0.4 + pulse * 0.45})`;
          ctx.lineWidth = 1.8 + pulse * 1.0;
          ctx.beginPath();
          ctx.arc(cx, cy, appleRadius * 1.12 + pulse * (cellSize * 0.04), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 3. Apple Body: Realistic 2-lobe silhouette with radial gradient
        ctx.save();
        const bodyGrad = ctx.createRadialGradient(
          cx - appleRadius * 0.35, cy - appleRadius * 0.3, appleRadius * 0.1,
          cx, cy, appleRadius * 1.15
        );
        if (isGolden) {
          bodyGrad.addColorStop(0, '#fef08a');
          bodyGrad.addColorStop(0.5, '#facc15');
          bodyGrad.addColorStop(1, '#a16207');
        } else if (isMega) {
          bodyGrad.addColorStop(0, '#fae8ff');
          bodyGrad.addColorStop(0.55, '#d946ef');
          bodyGrad.addColorStop(1, '#701a75');
        } else if (isTime) {
          bodyGrad.addColorStop(0, '#cffafe');
          bodyGrad.addColorStop(0.55, '#06b6d4');
          bodyGrad.addColorStop(1, '#0c4a6e');
        } else if (isMystery) {
          bodyGrad.addColorStop(0, '#ede9fe');
          bodyGrad.addColorStop(0.55, '#8b5cf6');
          bodyGrad.addColorStop(1, '#4c1d95');
        } else {
          bodyGrad.addColorStop(0, '#fca5a5');
          bodyGrad.addColorStop(0.55, '#ef4444');
          bodyGrad.addColorStop(1, '#991b1b');
        }

        ctx.fillStyle = bodyGrad;
        traceApplePath(ctx, cx, cy, appleRadius);
        ctx.fill();
        ctx.restore();

        // 4. Specular Gloss Highlights (upper-left shoulder reflection)
        ctx.save();
        ctx.fillStyle = isGolden
          ? 'rgba(255, 255, 255, 0.65)'
          : isMega
          ? 'rgba(255, 255, 255, 0.55)'
          : isTime
          ? 'rgba(255, 255, 255, 0.6)'
          : isMystery
          ? 'rgba(255, 255, 255, 0.55)'
          : 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.ellipse(
          cx - appleRadius * 0.36,
          cy - appleRadius * 0.28,
          appleRadius * 0.28,
          appleRadius * 0.14,
          -Math.PI / 4,
          0,
          Math.PI * 2
        );
        ctx.fill();

        // Secondary subtle specular reflection dot
        ctx.beginPath();
        ctx.arc(cx - appleRadius * 0.14, cy - appleRadius * 0.42, appleRadius * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 5. Curved Stem
        ctx.save();
        ctx.strokeStyle = isGolden ? '#854d0e' : '#78350f';
        ctx.lineWidth = Math.max(1.6, isMega ? cellSize * 0.065 : cellSize * 0.05);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy - appleRadius * 0.55);
        ctx.quadraticCurveTo(cx - appleRadius * 0.1, cy - appleRadius * 0.9, cx + appleRadius * 0.1, cy - appleRadius * 1.15);
        ctx.stroke();
        ctx.restore();

        // 6. Leaf (single leaf for normal/golden/time/mystery, double leaf for mega)
        if (isMega) {
          drawLeaf(ctx, cx + appleRadius * 0.05, cy - appleRadius * 0.85, cx + appleRadius * 0.65, cy - appleRadius * 1.12, '#22c55e', appleRadius * 0.24);
          drawLeaf(ctx, cx - appleRadius * 0.05, cy - appleRadius * 0.8, cx - appleRadius * 0.6, cy - appleRadius * 1.05, '#4ade80', appleRadius * 0.2);
        } else {
          const leafColor = isGolden ? '#84cc16' : '#22c55e';
          drawLeaf(ctx, cx + appleRadius * 0.05, cy - appleRadius * 0.85, cx + appleRadius * 0.65, cy - appleRadius * 1.12, leafColor, appleRadius * 0.22);
        }

        // 7. Type-Specific Embellishments & Badges
        if (isGolden) {
          // Sparkling twinkle stars
          const sparklePhase1 = timeSec * 4 + apple.x * 2;
          const s1 = Math.max(0, Math.sin(sparklePhase1));
          const size1 = s1 * (cellSize * 0.16);
          drawSparkle(ctx, cx + appleRadius * 0.45, cy - appleRadius * 0.35, size1, 0);

          const sparklePhase2 = timeSec * 4 + apple.x * 2 + Math.PI;
          const s2 = Math.max(0, Math.sin(sparklePhase2));
          const size2 = s2 * (cellSize * 0.13);
          drawSparkle(ctx, cx - appleRadius * 0.4, cy + appleRadius * 0.35, size2, Math.PI / 8);
        } else if (isMega) {
          // High-contrast "+2" badge indicator
          ctx.save();
          const badgeR = Math.max(9, cellSize * 0.22);
          ctx.fillStyle = 'rgba(24, 9, 36, 0.92)';
          ctx.strokeStyle = '#f5d0fe';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx, cy + 1, badgeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${Math.max(10, Math.round(cellSize * 0.32))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('+2', cx, cy + 1.5);
          ctx.restore();
        } else if (isTime) {
          // Crisp, high-contrast clock face / timer hands glyph readable even at small tile sizes
          ctx.save();
          const clockRadius = Math.max(8, cellSize * 0.2);
          ctx.fillStyle = 'rgba(8, 23, 44, 0.92)';
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = Math.max(1.2, cellSize * 0.04);
          ctx.beginPath();
          ctx.arc(cx, cy + 1, clockRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // 4 cardinal tick marks
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.7)';
          ctx.lineWidth = 1;
          const tickLen = clockRadius * 0.25;
          ctx.beginPath();
          ctx.moveTo(cx, cy + 1 - clockRadius);
          ctx.lineTo(cx, cy + 1 - clockRadius + tickLen);
          ctx.moveTo(cx, cy + 1 + clockRadius);
          ctx.lineTo(cx, cy + 1 + clockRadius - tickLen);
          ctx.moveTo(cx + clockRadius, cy + 1);
          ctx.lineTo(cx + clockRadius - tickLen, cy + 1);
          ctx.moveTo(cx - clockRadius, cy + 1);
          ctx.lineTo(cx - clockRadius + tickLen, cy + 1);
          ctx.stroke();

          // Hour hand (pointing to ~2:00)
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = Math.max(1.6, cellSize * 0.05);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx, cy + 1);
          ctx.lineTo(cx + clockRadius * 0.48, cy + 1 - clockRadius * 0.36);
          ctx.stroke();

          // Minute hand (pointing to 12:00)
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.3, cellSize * 0.04);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx, cy + 1);
          ctx.lineTo(cx, cy + 1 - clockRadius * 0.68);
          ctx.stroke();

          // Center pivot dot
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(cx, cy + 1, Math.max(1.5, cellSize * 0.04), 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        } else if (isMystery) {
          // Distinctive high-visibility "?" badge
          ctx.save();
          const badgeR = Math.max(9, cellSize * 0.22);
          ctx.fillStyle = 'rgba(28, 12, 48, 0.92)';
          ctx.strokeStyle = '#ddd6fe';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx, cy + 1, badgeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.shadowColor = '#a855f7';
          ctx.shadowBlur = 6;
          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${Math.max(11, Math.round(cellSize * 0.36))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('?', cx, cy + 1.5);
          ctx.restore();
        }
      });

      // Draw Animated Hint Path Overlay (if active)
      if (hintMovesRef.current && hintMovesRef.current.length > 0 && worm && worm.length > 0) {
        drawHintPathOverlay(ctx, cellSize, worm[0], hintMovesRef.current, cols, rows, timeSec);
      }

      // Draw Pip Worm Character (with Stage 3B smooth movement interpolation, head turning, and squash/stretch)
      const wormLen = worm.length;
      if (wormLen > 0) {
        const currentMoves = engine.moves || 0;
        const currentLevelNum = engine.level?.levelNumber ?? 0;

        // Resolve target head angle in radians
        let targetAngle = 0;
        if (direction === 'DOWN') {
          targetAngle = Math.PI / 2;
        } else if (direction === 'LEFT') {
          targetAngle = Math.PI;
        } else if (direction === 'UP') {
          targetAngle = -Math.PI / 2;
        }

        // 1. Detect state transitions (Initial mount, Level change, Sudden restart/reset, Forward move, Undo)
        const isFirstRun = visualWormRef.current === null;
        const isLevelChange = prevLevelNumRef.current !== null && prevLevelNumRef.current !== currentLevelNum;
        const isSuddenReset = prevMovesRef.current !== -1 && Math.abs(currentMoves - prevMovesRef.current) > 1;

        if (isFirstRun || isLevelChange || isSuddenReset) {
          // Snap immediately to current grid coordinates (prevents sliding across board on reset)
          visualWormRef.current = worm.map((s) => ({ gx: s.x, gy: s.y }));
          fromWormRef.current = worm.map((s) => ({ gx: s.x, gy: s.y }));
          targetWormRef.current = worm.map((s) => ({ gx: s.x, gy: s.y }));
          visualAngleRef.current = targetAngle;
          targetAngleRef.current = targetAngle;
          isMovingRef.current = false;
          animTimerRef.current = 0;
          prevMovesRef.current = currentMoves;
          prevDirectionRef.current = direction;
          prevLevelNumRef.current = currentLevelNum;

          // Clear any active reactions on reset/level change
          eatReactionRef.current = { active: false, timer: 0, duration: 400, type: 'normal' };
          isBlinkingRef.current = false;
          blinkElapsedRef.current = 0;
          idleTimerRef.current = 0;
        } else if (currentMoves === prevMovesRef.current + 1) {
          // Normal Forward Move:
          // Re-anchor start from current visual positions (enables seamless rapid inputs with 0ms visual hitching)
          const currentVisual = visualWormRef.current || [];
          const newFrom = [];
          for (let i = 0; i < wormLen; i++) {
            if (i < currentVisual.length) {
              newFrom.push({ gx: currentVisual[i].gx, gy: currentVisual[i].gy });
            } else {
              // Worm grew (apple collected): new segment smoothly starts from previous tail position
              const tailAnchor = currentVisual.length > 0
                ? currentVisual[currentVisual.length - 1]
                : { gx: worm[i].x, gy: worm[i].y };
              newFrom.push({ gx: tailAnchor.gx, gy: tailAnchor.gy });
            }
          }

          fromWormRef.current = newFrom;
          targetWormRef.current = worm.map((s) => ({ gx: s.x, gy: s.y }));
          targetAngleRef.current = targetAngle;

          // Rapid successive inputs shorten duration to 85ms so animation remains perfectly responsive
          const isRapidInput = isMovingRef.current && animTimerRef.current < animDurationRef.current * 0.7;
          animDurationRef.current = isRapidInput ? 85 : 110;
          animTimerRef.current = 0;
          isMovingRef.current = true;
          prevMovesRef.current = currentMoves;
          prevDirectionRef.current = direction;
        } else if (currentMoves === prevMovesRef.current - 1) {
          // Undo Move: smooth single-step reverse to restored snapshot
          const currentVisual = visualWormRef.current || [];
          const newFrom = [];
          for (let i = 0; i < wormLen; i++) {
            if (i < currentVisual.length) {
              newFrom.push({ gx: currentVisual[i].gx, gy: currentVisual[i].gy });
            } else {
              newFrom.push({ gx: worm[i].x, gy: worm[i].y });
            }
          }

          fromWormRef.current = newFrom;
          targetWormRef.current = worm.map((s) => ({ gx: s.x, gy: s.y }));
          targetAngleRef.current = targetAngle;
          animDurationRef.current = 100;
          animTimerRef.current = 0;
          isMovingRef.current = true;
          prevMovesRef.current = currentMoves;
          prevDirectionRef.current = direction;

          // Clear any active eating/blinking reaction on undo so state remains pure
          eatReactionRef.current = { active: false, timer: 0, duration: 400, type: 'normal' };
          isBlinkingRef.current = false;
          blinkElapsedRef.current = 0;
          idleTimerRef.current = 0;

          // Spawn Undo floating visual feedback at head
          const head = worm[0];
          if (head) {
            floatingTextsRef.current.push({
              text: '↩ Undo',
              x: head.x * cellSize + cellSize / 2,
              y: head.y * cellSize + cellSize / 2,
              color: '#c084fc',
              age: 0,
              maxLife: 800,
            });
          }
        } else if (direction !== prevDirectionRef.current) {
          // Static direction change without step
          targetAngleRef.current = targetAngle;
          prevDirectionRef.current = direction;
        }

        // 2. Advance movement interpolation timer and calculate quadratic ease-out progress
        let moveProgress = 1.0;
        let rawT = 1.0;
        if (isMovingRef.current) {
          animTimerRef.current += dt;
          rawT = Math.min(1.0, animTimerRef.current / animDurationRef.current);
          // Ease-out quad for crisp responsive start and organic soft deceleration
          moveProgress = 1 - (1 - rawT) * (1 - rawT);
          if (rawT >= 1.0) {
            isMovingRef.current = false;
          }
        }

        // Stage 3C: Update Idle & Personality Timers
        const isStill = !isMovingRef.current && engine.status === 'PLAYING';
        if (isStill) {
          idleTimerRef.current += dt;
          if (!isBlinkingRef.current) {
            blinkTimerRef.current += dt;
            if (blinkTimerRef.current >= nextBlinkTimeRef.current) {
              isBlinkingRef.current = true;
              blinkElapsedRef.current = 0;
              blinkTimerRef.current = 0;
              nextBlinkTimeRef.current = 3200 + Math.random() * 2000;
            }
          }
        } else {
          idleTimerRef.current = 0;
          isBlinkingRef.current = false;
          blinkElapsedRef.current = 0;
        }

        let currentBlinkProgress = 0;
        if (isBlinkingRef.current) {
          blinkElapsedRef.current += dt;
          currentBlinkProgress = Math.min(1.0, blinkElapsedRef.current / 130);
          if (blinkElapsedRef.current >= 130) {
            isBlinkingRef.current = false;
            blinkElapsedRef.current = 0;
          }
        }

        // Update Apple Eating Reaction
        if (eatReactionRef.current.active) {
          eatReactionRef.current.timer += dt;
          if (eatReactionRef.current.timer >= eatReactionRef.current.duration) {
            eatReactionRef.current.active = false;
          }
        }

        // Update Sprout Excitement (spring decay)
        if (engine.status === 'WON') {
          sproutExcitementRef.current = 1.0;
        } else if (isMovingRef.current) {
          sproutExcitementRef.current = Math.max(sproutExcitementRef.current, 0.45);
        } else if (sproutExcitementRef.current > 0) {
          sproutExcitementRef.current = Math.max(0, sproutExcitementRef.current - (dt / 1000) * 2.2);
        }

        // Check prefers-reduced-motion
        const prefersReducedMotion = typeof window !== 'undefined' &&
          window.matchMedia &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // Idle Breathing & Micro-Bobbing (subtle 0.8px organic breath)
        let idleBobY = 0;
        let idleBreath = 0;
        if (isStill && idleTimerRef.current > 300 && !prefersReducedMotion) {
          idleBreath = Math.sin(timeSec * 2.8) * 0.022;
          idleBobY = Math.sin(timeSec * 2.8) * Math.max(0.4, cellSize * 0.022);
        }

        // 3. Smooth angular slerp for head rotation (shortest arc)
        let angleDiff = targetAngleRef.current - visualAngleRef.current;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        const angleSpeed = Math.min(1.0, (dt / 1000) * 18); // ~18 rad/s
        visualAngleRef.current += angleDiff * angleSpeed;

        // 4. Subtle, tasteful squash and stretch along movement vector
        let headScaleX = 1.0;
        let headScaleY = 1.0;
        if (isMovingRef.current && rawT < 1.0) {
          // Bell curve bounce: peaks at rawT = 0.5 (mid-step)
          const bounce = Math.sin(rawT * Math.PI);
          headScaleX = 1.0 + bounce * 0.07; // slight forward stretch
          headScaleY = 1.0 - bounce * 0.05; // slight lateral compression
        }

        // 5. Interpolate visual grid coordinates for every segment
        const fromArr = fromWormRef.current || [];
        const targetArr = targetWormRef.current || [];
        const updatedVisual = [];

        for (let i = 0; i < wormLen; i++) {
          const fromPt = fromArr[i] || (worm[i] ? { gx: worm[i].x, gy: worm[i].y } : { gx: 0, gy: 0 });
          const targetPt = targetArr[i] || (worm[i] ? { gx: worm[i].x, gy: worm[i].y } : { gx: 0, gy: 0 });

          const curGx = fromPt.gx + (targetPt.gx - fromPt.gx) * moveProgress;
          const curGy = fromPt.gy + (targetPt.gy - fromPt.gy) * moveProgress;

          updatedVisual.push({ gx: curGx, gy: curGy });
        }
        visualWormRef.current = updatedVisual;

        // 6. Convert visual grid coordinates into pixel centers and radii (including Victory Vortex Suction)
        const baseRadius = cellSize * 0.42;
        const segData = [];

        for (let i = 0; i < wormLen; i++) {
          const curPos = updatedVisual[i] || { gx: worm[i].x, gy: worm[i].y };
          const cx = curPos.gx * cellSize + cellSize / 2;
          const cy = curPos.gy * cellSize + cellSize / 2;

          let radius = baseRadius;
          if (i === 0) {
            radius = baseRadius * 1.15;
          } else if (i === wormLen - 1 && wormLen > 1) {
            radius = baseRadius * (wormLen > 2 ? 0.78 : 0.85);
          }

          let segCx = cx;
          let segCy = cy;
          let segRadius = radius;

          // Victory Vortex Suction Animation: segments smoothly spiral and shrink into portal center
          if (engine.status === 'WON') {
            const victoryElapsed = victoryTimerRef.current;
            const delay = (wormLen - 1 - i) * 60;
            const pullProgress = Math.min(1, Math.max(0, (victoryElapsed - delay) / 450));
            segCx = cx + (portalCx - cx) * pullProgress;
            segCy = cy + (portalCy - cy) * pullProgress;
            segRadius = radius * (1 - pullProgress * 0.8);
          }

          segData.push({ x: segCx, y: segCy, radius: segRadius });
        }

        // 7. Draw tangent capsule bridges connecting adjacent segments (rendered underneath discs)
        for (let i = wormLen - 1; i > 0; i--) {
          const curr = segData[i];
          const prev = segData[i - 1];
          drawPipBodyBridge(ctx, curr.x, curr.y, curr.radius, prev.x, prev.y, prev.radius, i);
        }

        // 8. Draw body segments from tail to neck (i = wormLen - 1 down to 1)
        for (let i = wormLen - 1; i > 0; i--) {
          const seg = segData[i];
          const isTail = i === wormLen - 1 && wormLen > 1;
          drawPipBodySegment(ctx, seg.x, seg.y, seg.radius, i, isTail);
        }

        // 9. Draw Pip's expressive head LAST on top of everything (with smooth visual angle, squash/stretch, personality faceState & sprout excitement)
        const faceState = {
          blinkProgress: currentBlinkProgress,
          eatActive: eatReactionRef.current.active && engine.status === 'PLAYING',
          eatProgress: eatReactionRef.current.active
            ? Math.min(1.0, eatReactionRef.current.timer / eatReactionRef.current.duration)
            : 0,
          appleType: eatReactionRef.current.type,
          timeSec,
        };

        const head = segData[0];
        drawPipHead(
          ctx,
          head.x,
          head.y + idleBobY,
          head.radius,
          visualAngleRef.current,
          engine.status,
          timeSec,
          headScaleX * (1.0 + idleBreath),
          headScaleY * (1.0 + idleBreath * 0.8),
          faceState,
          sproutExcitementRef.current
        );
      }

      // Draw Collection Burst Particles (rendered on top for maximum visual satisfaction)
      if (particlesRef.current.length > 0) {
        ctx.save();
        const aliveParticles = [];
        for (let i = 0; i < particlesRef.current.length; i++) {
          const p = particlesRef.current[i];
          p.age += dt;
          if (p.age < p.maxLife) {
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.93;
            p.vy *= 0.93;
            aliveParticles.push(p);

            const progress = p.age / p.maxLife;
            const alpha = Math.max(0, 1 - progress);
            const curSize = p.size * (1 - progress * 0.4);

            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, curSize, 0, Math.PI * 2);
            ctx.fill();

            if (p.sparkleColor && curSize > 1.5) {
              ctx.fillStyle = p.sparkleColor;
              ctx.beginPath();
              ctx.arc(p.x, p.y, curSize * 0.4, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        particlesRef.current = aliveParticles.slice(-70);
        ctx.restore();
      }

      // Draw Floating Feedback Texts (+100, +50, +2 Growth, +5 Moves, Key Found, Pit Bridged)
      if (floatingTextsRef.current.length > 0) {
        ctx.save();
        const activeTexts = [];
        for (let i = 0; i < floatingTextsRef.current.length; i++) {
          const ft = floatingTextsRef.current[i];
          ft.age += dt;
          if (ft.age < ft.maxLife) {
            activeTexts.push(ft);
            const progress = ft.age / ft.maxLife;
            const alpha = Math.max(0, 1 - progress);
            const floatOffset = progress * (cellSize * 0.85);

            ctx.globalAlpha = alpha;
            ctx.font = `bold ${Math.max(11, Math.round(cellSize * 0.38))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // High-contrast text outline
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
            ctx.lineWidth = 3.5;
            ctx.strokeText(ft.text, ft.x, ft.y - floatOffset);

            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y - floatOffset);
          }
        }
        floatingTextsRef.current = activeTexts;
        ctx.restore();
      }

      ctx.restore();
      animationFrameRef.current = requestAnimationFrame(render);
    };

    animationFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      particlesRef.current = [];
    };
  }, [engine]);

  // Touch / Swipe Gesture Handlers
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now(),
      };
      isSwipingRef.current = true;
    }
  };

  const handleTouchMove = (e) => {
    // Prevent accidental page scrolling or pull-to-refresh while swiping on the game board
    if (e.cancelable && isSwipingRef.current) {
      e.preventDefault();
    }
  };

  const handleTouchEnd = (e) => {
    if (!isSwipingRef.current) return;
    isSwipingRef.current = false;

    if (!onMove || !e.changedTouches || e.changedTouches.length === 0) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    const dist = Math.hypot(dx, dy);
    const dt = Date.now() - touchStartRef.current.time;
    const now = Date.now();

    // Minimum swipe threshold of 24px within 750ms and 120ms debounce to prevent double triggers
    if (dist >= 24 && dt < 750 && now - lastSwipeTimeRef.current > 120) {
      lastSwipeTimeRef.current = now;
      if (Math.abs(dx) > Math.abs(dy)) {
        onMove(dx > 0 ? 'RIGHT' : 'LEFT');
      } else {
        onMove(dy > 0 ? 'DOWN' : 'UP');
      }
    }
  };

  const handleTouchCancel = () => {
    isSwipingRef.current = false;
  };

  return (
    <div className="game-canvas-wrapper" style={{ touchAction: 'none' }}>
      <canvas
        ref={canvasRef}
        className="game-canvas"
        style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        onClick={(e) => {
          if (!onCellClick || !engine) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const displayWidth = parseFloat(e.currentTarget.style.width) || rect.width;
          const cellSize = displayWidth / engine.cols;
          const clickX = Math.floor((e.clientX - rect.left) / cellSize);
          const clickY = Math.floor((e.clientY - rect.top) / cellSize);
          onCellClick(clickX, clickY);
        }}
      />
    </div>
  );
}

GameCanvas.propTypes = {
  engine: PropTypes.object.isRequired,
  onMove: PropTypes.func,
  onCellClick: PropTypes.func,
  hintMoves: PropTypes.arrayOf(PropTypes.string),
  boosterTrigger: PropTypes.number,
};

export default GameCanvas;
