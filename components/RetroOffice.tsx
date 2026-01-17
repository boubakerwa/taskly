'use client';

import { useEffect, useRef, useState } from 'react';
import * as PIXI from 'pixi.js';
import type { Persona, Task } from '@/lib/types';
import { isTaskOverdue } from '@/lib/timeUtils';

const W = 1200;
const H = 650;

interface RetroOfficeProps {
  personas: Persona[];
  tasks: Task[];
  inboxCount?: number;
  dayStartedAt?: string | null;
  focusedPersona?: Persona | null;
  onPersonaClick?: (persona: Persona) => void;
  onExitFocus?: () => void;
  onAddTask?: () => void;
  onOpenToday?: () => void;
  onOpenAllTasks?: () => void;
  onOpenSettings?: () => void;
  onDailyClick?: () => void;
  onDropOnPersona?: (taskId: string, personaId: string) => void;
}

export default function RetroOffice({ personas, tasks, inboxCount = 0, dayStartedAt, focusedPersona, onPersonaClick, onExitFocus, onAddTask, onOpenToday, onOpenAllTasks, onOpenSettings, onDailyClick, onDropOnPersona }: RetroOfficeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const sceneRef = useRef<{
    personaSprites: Map<string, { 
      sprite: PIXI.Sprite; 
      bubble: ReturnType<typeof speechBubble>; 
      queueText: PIXI.Text;
      baseY: number;
      animOffset: number;
      isWorking: boolean;
      deskX: number;
      deskY: number;
      taskPile: PIXI.Container;
      baseX: number;
      targetX: number;
      targetY: number;
      currentX: number;
      currentY: number;
    }>;
    doneCountText: PIXI.Text | null;
    clockText: PIXI.Text | null;
    postman: { 
      sprite: PIXI.Sprite; 
      targetX: number; 
      currentX: number; 
      visible: boolean;
      state: 'idle' | 'walking_to_inbox' | 'at_inbox' | 'delivering' | 'walking_out';
      deliveryQueue: Array<{ personaId: string; taskId: string }>;
      currentDeliveryIndex: number;
      holdingCards: PIXI.Container;
    } | null;
    pet: {
      sprite: PIXI.Sprite;
      targetX: number;
      targetY: number;
      currentX: number;
      currentY: number;
      waitTime: number;
    } | null;
    inMeeting: boolean;
    meetingState: 'idle' | 'walking_to_meeting' | 'in_meeting' | 'walking_back';
    officeContainer: PIXI.Container | null;
    meetingRoomContainer: PIXI.Container | null;
  }>({ personaSprites: new Map(), doneCountText: null, clockText: null, postman: null, pet: null, inMeeting: false, meetingState: 'idle', officeContainer: null, meetingRoomContainer: null });

  useEffect(() => {
    if (!containerRef.current) return;

    let app: PIXI.Application | null = null;
    let isMounted = true;
    let resizeObserver: ResizeObserver | null = null;
    let updateCanvasSize: (() => void) | null = null;

    const init = async () => {
      try {
        // Create PixiJS app
        app = new PIXI.Application();
        await app.init({
          width: W,
          height: H,
          backgroundColor: 0x2b2b2b, // dark border behind room
          antialias: false,
          resolution: 1,
          autoDensity: false,
          autoStart: false, // Don't auto-render until scene is ready
        });

        if (!isMounted || !containerRef.current || !app || !app.renderer) return;

        appRef.current = app;

        // Get canvas - try different properties for PixiJS v8
        const canvas = (app.canvas || (app as any).view || app.renderer?.canvas) as HTMLCanvasElement;
        if (!canvas) {
          console.error('Canvas not found. App:', app, 'Renderer:', app.renderer);
          return;
        }
        
        console.log('Canvas found:', canvas, 'Dimensions:', canvas.width, canvas.height);
        
        // Add pixel-canvas class for crisp rendering
        canvas.className = 'pixel-canvas';
        // Set canvas z-index lower than drop zones, and allow pointer events to pass through to drop zones
        canvas.style.position = 'relative';
        canvas.style.zIndex = '1';
        
        // Scale canvas to fit container while maintaining aspect ratio
        updateCanvasSize = () => {
          if (!containerRef.current || !canvas) return;
          const container = containerRef.current;
          const containerWidth = container.clientWidth;
          const containerHeight = container.clientHeight;
          
          // Calculate scale to fit container while maintaining aspect ratio
          const scaleX = containerWidth / W;
          const scaleY = containerHeight / H;
          const scale = Math.min(scaleX, scaleY, 1); // Don't scale up, only down
          
          const scaledWidth = W * scale;
          const scaledHeight = H * scale;
          
          canvas.style.width = `${scaledWidth}px`;
          canvas.style.height = `${scaledHeight}px`;
          canvas.style.objectFit = 'contain';
          canvas.style.display = 'block';
          canvas.style.imageRendering = 'pixelated';
          canvas.style.margin = 'auto';
        };
        
        // Initial sizing - wait a bit for container to be properly sized
        setTimeout(updateCanvasSize, 100);
        
        // Update on resize
        resizeObserver = new ResizeObserver(updateCanvasSize);
        if (containerRef.current) {
          resizeObserver.observe(containerRef.current);
        }
        
        // Also listen to window resize as fallback
        window.addEventListener('resize', updateCanvasSize);
        
        // Add canvas to container (don't clear - React children need to stay!)
        if (containerRef.current) {
          // Remove any existing canvas first (but keep React children)
          const existingCanvas = containerRef.current.querySelector('canvas');
          if (existingCanvas && existingCanvas.parentNode) {
            existingCanvas.parentNode.removeChild(existingCanvas);
          }
          // Append the new canvas (React children will be siblings)
          containerRef.current.appendChild(canvas);
          console.log('Canvas added to container, canvas element:', canvas);
        }

        // Wait a frame to ensure renderer is ready and canvas is in DOM
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Verify canvas is in DOM before building scene
        if (!containerRef.current || !containerRef.current.contains(canvas)) {
          console.error('Canvas not in DOM, cannot build scene');
          return;
        }

        // Build the scene
        try {
          buildScene(app, personas, sceneRef.current, onPersonaClick, dayStartedAt);
          console.log('Scene built successfully, officeContainer:', sceneRef.current.officeContainer);
        } catch (e) {
          console.error('Error building scene:', e);
          return;
        }
        
        // Setup Start Workday (walk-in animation)
        (window as any).startWorkday = () => {
          if (!sceneRef.current) return;
          
          console.log('Starting workday - personas walking in!');
          
          // Animate all personas walking from off-screen to their desks
          sceneRef.current.personaSprites.forEach((personaData) => {
            // Start from left side off-screen
            personaData.currentX = -50;
            personaData.currentY = personaData.baseY;
            personaData.sprite.x = -50;
            personaData.sprite.y = personaData.baseY;
            
            // Set target to desk
            personaData.targetX = personaData.baseX;
            personaData.targetY = personaData.baseY;
            
            // Make visible
            personaData.sprite.visible = true;
            personaData.sprite.scale.x = 2; // Face right (walking in)
          });
        };
        
        // Setup meeting system
        (window as any).startDailyMeeting = () => {
          if (!sceneRef.current || sceneRef.current.inMeeting) return;
          
          sceneRef.current.inMeeting = true;
          sceneRef.current.meetingState = 'walking_to_meeting';
          
          // Show meeting room, hide office
          if (sceneRef.current.meetingRoomContainer) {
            sceneRef.current.meetingRoomContainer.visible = true;
          }
          if (sceneRef.current.officeContainer) {
            sceneRef.current.officeContainer.visible = false;
          }
          
          // Meeting room positions (around the conference table)
          const meetingPositions = [
            { x: 340, y: 350 },  // Left side top
            { x: 340, y: 410 },  // Left side bottom
            { x: 620, y: 350 },  // Right side top
            { x: 620, y: 410 },  // Right side bottom
          ];
          
          // Send everyone to meeting and bring to front
          let index = 0;
          sceneRef.current.personaSprites.forEach((personaData) => {
            const pos = meetingPositions[index % meetingPositions.length];
            personaData.targetX = pos.x;
            personaData.targetY = pos.y;
            personaData.bubble.hide();
            
            // Move persona to meeting room layer
            if (personaData.sprite.parent && sceneRef.current.meetingRoomContainer) {
              personaData.sprite.parent.removeChild(personaData.sprite);
              sceneRef.current.meetingRoomContainer.addChild(personaData.sprite);
            }
            // Also move bubble if needed
            if (personaData.bubble && personaData.bubble.parent && sceneRef.current.meetingRoomContainer) {
              personaData.bubble.parent.removeChild(personaData.bubble);
              sceneRef.current.meetingRoomContainer.addChild(personaData.bubble);
            }
            
            index++;
          });
        };
        
        // Flash inbox when task added
        (window as any).flashInbox = () => {
          if (!sceneRef.current || !app || !app.stage) return;
          
          // Create a flash effect near inbox area
          const flash = new PIXI.Graphics();
          flash.beginFill(0xffd700, 0.5);
          flash.circle(0, 0, 30);
          flash.endFill();
          flash.x = 100;
          flash.y = 200;
          app.stage.addChild(flash);
          
          let scale = 0;
          const flashAnim = () => {
            if (!app || !app.stage) return;
            
            scale += 0.1;
            flash.scale.set(scale);
            flash.alpha = 1 - scale;
            
            if (scale >= 2) {
              try {
                app.stage.removeChild(flash);
                app.ticker.remove(flashAnim);
              } catch (e) {
                // Ignore if already removed
              }
            }
          };
          app.ticker.add(flashAnim);
        };
        
        // Celebration when task is marked done
        (window as any).celebrateTaskDone = () => {
          if (!sceneRef.current || !app || !app.stage) return;
          
          // Create celebration confetti!
          for (let i = 0; i < 20; i++) {
            const confetti = new PIXI.Graphics();
            const colors = [0xffd700, 0xff69b4, 0x87ceeb, 0x90ee90, 0xffa500];
            confetti.beginFill(colors[Math.floor(Math.random() * colors.length)]);
            confetti.drawRect(0, 0, 8, 8);
            confetti.endFill();
            
            confetti.x = W / 2 + (Math.random() - 0.5) * 200;
            confetti.y = H / 2;
            confetti.rotation = Math.random() * Math.PI * 2;
            
            app.stage.addChild(confetti);
            
            // Animate falling
            const velocityX = (Math.random() - 0.5) * 10;
            const velocityY = -5 - Math.random() * 5;
            const rotationSpeed = (Math.random() - 0.5) * 0.3;
            
            let vx = velocityX;
            let vy = velocityY;
            
            const animateConfetti = () => {
              if (!app || !app.stage) return;
              
              confetti.x += vx;
              confetti.y += vy;
              confetti.rotation += rotationSpeed;
              vy += 0.3; // Gravity
              
              if (confetti.y > H + 50) {
                try {
                  app.stage.removeChild(confetti);
                  app.ticker.remove(animateConfetti);
                } catch (e) {
                  // Ignore if already removed
                }
              }
            };
            
            app.ticker.add(animateConfetti);
            
            // Remove after 3 seconds regardless
            setTimeout(() => {
              if (!app || !app.stage || !app.ticker) return;
              
              if (confetti.parent) {
                try {
                  app.stage.removeChild(confetti);
                } catch (e) {
                  // Ignore if already removed
                }
              }
              try {
                app.ticker.remove(animateConfetti);
              } catch (e) {
                // Ignore if already removed
              }
            }, 3000);
          }
          
          // Make personas jump for joy!
          sceneRef.current.personaSprites.forEach((personaData) => {
            const sprite = personaData.sprite;
            const originalY = sprite.y;
            let jumpTime = 0;
            
            const jumpAnimation = () => {
              if (!app || !app.ticker) return;
              
              jumpTime += 0.2;
              sprite.y = originalY - Math.abs(Math.sin(jumpTime)) * 20;
              
              if (jumpTime >= Math.PI * 2) {
                sprite.y = originalY;
                try {
                  app.ticker.remove(jumpAnimation);
                } catch (e) {
                  // Ignore if already removed
                }
              }
            };
            
            if (app && app.ticker) {
              app.ticker.add(jumpAnimation);
            }
          });
        };
        
        (window as any).endDailyMeeting = () => {
          if (!sceneRef.current || !sceneRef.current.inMeeting) return;
          
          sceneRef.current.meetingState = 'walking_back';
          
          // Hide meeting room, show office
          if (sceneRef.current.meetingRoomContainer) {
            sceneRef.current.meetingRoomContainer.visible = false;
          }
          if (sceneRef.current.officeContainer) {
            sceneRef.current.officeContainer.visible = true;
          }
          
          // Send everyone back to their desks and move back to office container
          sceneRef.current.personaSprites.forEach((personaData) => {
            personaData.targetX = personaData.baseX;
            personaData.targetY = personaData.baseY;
            
            // Move persona back to office container
            if (personaData.sprite.parent && sceneRef.current.officeContainer) {
              personaData.sprite.parent.removeChild(personaData.sprite);
              sceneRef.current.officeContainer.addChild(personaData.sprite);
            }
            // Move bubble back too
            if (personaData.bubble && personaData.bubble.parent && sceneRef.current.officeContainer) {
              personaData.bubble.parent.removeChild(personaData.bubble);
              sceneRef.current.officeContainer.addChild(personaData.bubble);
            }
          });
          
          // After animation, mark meeting as over
          setTimeout(() => {
            if (sceneRef.current) {
              sceneRef.current.inMeeting = false;
              sceneRef.current.meetingState = 'idle';
            }
          }, 2000);
        };
        
        // Setup delivery queue system
        let deliveryBatchTimeout: NodeJS.Timeout | null = null;
        
        (window as any).queuePostmanDelivery = (personaId: string, taskId: string) => {
          if (!sceneRef.current.postman) return;
          
          // Add to queue
          sceneRef.current.postman.deliveryQueue.push({ personaId, taskId });
          
          // Clear existing timeout
          if (deliveryBatchTimeout) {
            clearTimeout(deliveryBatchTimeout);
          }
          
          // Wait 800ms for more tasks, then start delivery round
          deliveryBatchTimeout = setTimeout(() => {
            if (!sceneRef.current.postman) return;
            const postman = sceneRef.current.postman;
            
            if (postman.deliveryQueue.length === 0) return;
            
            console.log('Starting delivery round with', postman.deliveryQueue.length, 'deliveries');
            
            // Show postman if not visible
            if (!postman.visible) {
              postman.visible = true;
              postman.currentX = -50;
              postman.sprite.x = -50;
              postman.state = 'walking_to_inbox';
              postman.targetX = 80;
            }
            
            // Create visual cards for each delivery
            postman.holdingCards.removeChildren();
            for (let i = 0; i < Math.min(postman.deliveryQueue.length, 5); i++) {
              const card = new PIXI.Graphics();
              card.beginFill(0xf5f0e6);
              card.lineStyle(2, 0x6b5b4f, 1);
              card.drawRect(0, 0, 16, 20);
              card.endFill();
              card.x = i * 3; // Stack them
              card.y = -i * 2;
              postman.holdingCards.addChild(card);
            }
            
            // Wait a moment for postman to reach inbox, then start delivery
            setTimeout(() => {
              if (!sceneRef.current.postman) return;
              const postman = sceneRef.current.postman;
              
              // Start delivery round
              postman.state = 'delivering';
              postman.currentDeliveryIndex = 0;
              
              console.log('Delivery state set, first target:', postman.deliveryQueue[0]);
              
              // Set first delivery target
              if (postman.deliveryQueue.length > 0) {
                const firstDelivery = postman.deliveryQueue[0];
                const personaData = sceneRef.current.personaSprites.get(firstDelivery.personaId);
                if (personaData) {
                  console.log('Setting target to desk at x:', personaData.deskX - 40);
                  postman.targetX = personaData.deskX - 40;
                }
              }
            }, 1500); // Give postman time to walk to inbox first
            
            deliveryBatchTimeout = null;
          }, 800);
        };
        
        // Start animation loop
        let animTime = 0;
        app.ticker.add(() => {
          animTime += 0.05;
          
          // Update clock every frame
          if (sceneRef.current.clockText) {
            const now = new Date();
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            sceneRef.current.clockText.text = `${hours}:${minutes}:${seconds}`;
          }
          
          // Animate postman
          if (sceneRef.current.postman && sceneRef.current.postman.visible) {
            const postman = sceneRef.current.postman;
            const diff = postman.targetX - postman.currentX;
            
            if (Math.abs(diff) > 2) {
              // Walk towards target (slower for more visible animation)
              postman.currentX += diff * 0.03; // Slower, smoother movement
              postman.sprite.x = postman.currentX;
              
              // Walking animation: bob up and down
              const walkBob = Math.sin(animTime * 8) * 3;
              postman.sprite.y = 100 + walkBob;
              
              // Face direction of movement
              if (diff > 0) {
                postman.sprite.scale.x = 2; // Face right
              } else {
                postman.sprite.scale.x = -2; // Face left
              }
              
              // Cards follow postman if holding
              if (postman.holdingCards && postman.holdingCards.children.length > 0) {
                postman.holdingCards.x = postman.currentX + 10;
                postman.holdingCards.y = 90 + walkBob;
              }
            } else {
              // Reached destination
              if (postman.state === 'walking_to_inbox') {
                console.log('Postman reached inbox');
                postman.state = 'at_inbox';
              } else if (postman.state === 'delivering') {
                console.log('Postman reached delivery point, current index:', postman.currentDeliveryIndex);
                // Check if we have deliveries to make
                if (postman.currentDeliveryIndex < postman.deliveryQueue.length) {
                  const delivery = postman.deliveryQueue[postman.currentDeliveryIndex];
                  const personaData = sceneRef.current.personaSprites.get(delivery.personaId);
                  
                  if (personaData) {
                    // Add card to desk pile
                    const card = new PIXI.Graphics();
                    card.beginFill(0xf5f0e6);
                    card.lineStyle(1, 0x6b5b4f, 1);
                    card.drawRect(0, 0, 12, 16);
                    card.endFill();
                    const pileCount = personaData.taskPile.children.length;
                    card.x = pileCount * 2;
                    card.y = -pileCount * 2;
                    personaData.taskPile.addChild(card);
                    
                    // Remove one card from holding stack
                    if (postman.holdingCards.children.length > 0) {
                      postman.holdingCards.removeChildAt(0);
                    }
                  }
                  
                  // Move to next delivery
                  postman.currentDeliveryIndex++;
                  
                  if (postman.currentDeliveryIndex < postman.deliveryQueue.length) {
                    // Go to next desk
                    const nextDelivery = postman.deliveryQueue[postman.currentDeliveryIndex];
                    const nextPersonaData = sceneRef.current.personaSprites.get(nextDelivery.personaId);
                    if (nextPersonaData) {
                      postman.targetX = nextPersonaData.deskX - 40;
                    }
                  } else {
                    // All deliveries done, return to inbox or leave
                    postman.deliveryQueue = [];
                    postman.currentDeliveryIndex = 0;
                    postman.holdingCards.removeChildren();
                    
                    // Always return to inbox after delivery, then check inbox state
                    postman.state = 'walking_to_inbox';
                    postman.targetX = 80;
                  }
                }
              } else if (postman.state === 'at_inbox') {
                // At inbox, check if we should leave
                const currentInboxCount = tasks.filter(t => t.status === 'inbox').length;
                if (currentInboxCount === 0 && postman.deliveryQueue.length === 0) {
                  postman.state = 'walking_out';
                  postman.targetX = -50;
                }
              } else if (postman.state === 'walking_out' && postman.currentX < -40) {
                postman.visible = false;
                postman.state = 'idle';
              }
            }
          }
          
          // Animate office cat
          if (sceneRef.current.pet) {
            const pet = sceneRef.current.pet;
            const diffX = pet.targetX - pet.currentX;
            const diffY = pet.targetY - pet.currentY;
            const isMoving = Math.abs(diffX) > 2 || Math.abs(diffY) > 2;
            
            if (isMoving) {
              // Walk to target
              pet.currentX += diffX * 0.02; // Slow cat walk
              pet.currentY += diffY * 0.02;
              pet.sprite.x = pet.currentX;
              pet.sprite.y = pet.currentY;
              
              // Face direction
              pet.sprite.scale.x = diffX > 0 ? 1.5 : -1.5;
              
              // Walking bob
              const walkBob = Math.sin(animTime * 6) * 1;
              pet.sprite.y += walkBob;
            } else {
              // Wait a bit, then choose new target
              pet.waitTime++;
              
              if (pet.waitTime > 200) { // Wait ~4 seconds
                pet.waitTime = 0;
                // Pick random spot in office (adjusted for larger canvas)
                pet.targetX = 120 + Math.random() * 960;
                pet.targetY = 180 + Math.random() * 430;
              }
              
              // Idle cat animation (tail swish)
              pet.sprite.rotation = Math.sin(animTime * 2) * 0.05;
            }
          }
          
          // Animate all personas
          sceneRef.current.personaSprites.forEach((personaData, id) => {
            const { sprite, baseY, animOffset, isWorking, bubble, targetX, targetY, currentX, currentY } = personaData;
            
            // Get persona's task stats
            const personaTasks = tasks.filter(t => t.personaId === id);
            const queuedCount = personaTasks.filter(t => t.status === 'queued').length;
            const overdueTasks = personaTasks.filter(t => isTaskOverdue(t)).length;
            
            // Determine animation state
            let animState = 'idle';
            if (queuedCount === 0 && !isWorking) animState = 'bored';
            if (queuedCount >= 5) animState = 'stressed';
            if (overdueTasks > 0) animState = 'panic';
            if (isWorking && queuedCount <= 2) animState = 'working';
            if (isWorking && queuedCount > 2) animState = 'overwhelmed';
            
            // Check if persona needs to move (meeting or going back)
            const diffX = targetX - currentX;
            const diffY = targetY - currentY;
            const isMoving = Math.abs(diffX) > 1 || Math.abs(diffY) > 1;
            
            if (isMoving) {
              // Walk to target
              personaData.currentX += diffX * 0.04;
              personaData.currentY += diffY * 0.04;
              sprite.x = personaData.currentX;
              sprite.y = personaData.currentY;
              
              // Walking bob
              const walkBob = Math.sin(animTime * 8) * 2;
              sprite.y += walkBob;
              
              // Arm swing while walking
              sprite.rotation = Math.sin(animTime * 8) * 0.05;
              
              // Face direction
              if (Math.abs(diffX) > Math.abs(diffY)) {
                sprite.scale.x = diffX > 0 ? 2 : -2;
              }
              
              // Check if reached meeting room
              if (sceneRef.current.meetingState === 'walking_to_meeting' && !isMoving) {
                sceneRef.current.meetingState = 'in_meeting';
              }
            } else if (sceneRef.current.inMeeting && sceneRef.current.meetingState === 'in_meeting') {
              // At meeting: gentle idle bob
              const sway = Math.sin(animTime * 0.5 + animOffset) * 1;
              sprite.y = targetY + sway;
              sprite.rotation = 0;
              sprite.scale.x = 2; // Face forward
            } else if (!sceneRef.current.inMeeting) {
              // Different animations based on state
              switch(animState) {
                case 'bored':
                  // Super slow sway, yawning
                  const boredSway = Math.sin(animTime * 0.3 + animOffset) * 2;
                  sprite.y = baseY + boredSway;
                  sprite.rotation = Math.sin(animTime * 0.2 + animOffset) * 0.1; // Big head tilt
                  sprite.tint = 0xaaaaaa; // Dimmed
                  break;
                  
                case 'stressed':
                  // Faster nervous movements
                  const stressBob = Math.sin(animTime * 4 + animOffset) * 1.5;
                  const stressSway = Math.sin(animTime * 5 + animOffset) * 1;
                  sprite.y = baseY + stressBob;
                  sprite.x += stressSway - (Math.sin((animTime - 0.05) * 5 + animOffset) * 1);
                  sprite.rotation = Math.sin(animTime * 4 + animOffset) * 0.05;
                  sprite.tint = 0xffdddd; // Slightly red
                  break;
                  
                case 'panic':
                  // Rapid shaking!
                  sprite.x += Math.sin(animTime * 20) * 2;
                  sprite.y = baseY + Math.sin(animTime * 15) * 3;
                  sprite.rotation = Math.sin(animTime * 10) * 0.1;
                  sprite.tint = 0xff9999; // Red tint
                  break;
                  
                case 'working':
                  // Focused working
                  const workBob = Math.sin(animTime * 3 + animOffset) * 1;
                  sprite.y = baseY + workBob;
                  sprite.rotation = Math.sin(animTime * 2 + animOffset) * 0.03;
                  sprite.tint = 0xffffff;
                  bubble.y = baseY - 40 + workBob;
                  break;
                  
                case 'overwhelmed':
                  // Working but stressed
                  const overwhelmedBob = Math.sin(animTime * 5 + animOffset) * 2;
                  sprite.y = baseY + overwhelmedBob;
                  sprite.rotation = Math.sin(animTime * 4 + animOffset) * 0.08;
                  sprite.tint = 0xffdddd;
                  bubble.y = baseY - 40 + overwhelmedBob;
                  break;
                  
                default: // idle
                  // Normal gentle sway
                  const idleSway = Math.sin(animTime * 0.8 + animOffset) * 1.2;
                  sprite.y = baseY + idleSway;
                  sprite.rotation = Math.sin(animTime * 0.4 + animOffset) * 0.03;
                  sprite.tint = 0xcccccc;
                  break;
              }
            }
          });
        });
        
        // Now start the ticker and render
        app.start();
        console.log('App started, rendering...');
      } catch (error) {
        console.error('Error initializing PixiJS:', error);
      }
    };

    init();

    return () => {
      isMounted = false;
      // Cleanup resize observer if it exists
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      // Remove window resize listener
      if (updateCanvasSize) {
        window.removeEventListener('resize', updateCanvasSize);
      }
      if (app) {
        try {
          // Check if app and renderer still exist before destroying
          if (app.renderer) {
            app.destroy(true, { removeView: true });
          }
        } catch (e) {
          console.error('Cleanup error:', e);
        }
      }
      // Clear container
      if (containerRef.current) {
        try {
          containerRef.current.innerHTML = '';
        } catch (e) {
          console.error('Container cleanup error:', e);
        }
      }
      appRef.current = null;
    };
  }, []);

  // Update office when tasks change
  useEffect(() => {
    if (!appRef.current || !sceneRef.current) return;
    
    updateOfficeState(tasks, personas, sceneRef.current, inboxCount, dayStartedAt);
  }, [tasks, personas, inboxCount, dayStartedAt]);

  // Desk positions in canvas coordinates (W=1200, H=650)
  const deskPositions = [
    { x: 180, y: 200 },  // Top left
    { x: 820, y: 200 },  // Top right
    { x: 180, y: 440 },  // Bottom left
    { x: 820, y: 440 },  // Bottom right
  ];

  // State to track canvas dimensions for accurate drop zone positioning
  const [canvasScale, setCanvasScale] = useState({ scale: 1, offsetX: 0, offsetY: 0, width: W, height: H });
  const [draggedOverPersona, setDraggedOverPersona] = useState<string | null>(null);

  // Calculate canvas position and scale
  useEffect(() => {
    if (!containerRef.current || !appRef.current) return;

    const updateCanvasPosition = () => {
      if (!containerRef.current || !appRef.current) return;
      
      const container = containerRef.current;
      const containerWidth = container.clientWidth;
      const containerHeight = container.clientHeight;
      
      // Calculate scale to fit container while maintaining aspect ratio (same as canvas)
      const scaleX = containerWidth / W;
      const scaleY = containerHeight / H;
      const scale = Math.min(scaleX, scaleY, 1); // Don't scale up, only down
      
      const scaledWidth = W * scale;
      const scaledHeight = H * scale;
      
      // Calculate centering offset
      const offsetX = (containerWidth - scaledWidth) / 2;
      const offsetY = (containerHeight - scaledHeight) / 2;
      
      const newScale = { scale, offsetX, offsetY, width: scaledWidth, height: scaledHeight };
      setCanvasScale(newScale);
      console.log('📐 Canvas scale updated:', newScale);
    };

    // Initial calculation - wait a bit for canvas to be rendered
    const timeout = setTimeout(updateCanvasPosition, 200);

    // Update on resize
    const resizeObserver = new ResizeObserver(updateCanvasPosition);
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    window.addEventListener('resize', updateCanvasPosition);

    return () => {
      clearTimeout(timeout);
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateCanvasPosition);
    };
  }, [appRef.current]);

  return (
    <div ref={containerRef} className="w-full h-full flex items-center justify-center overflow-hidden relative">
      {/* HTML drop zones overlaid on canvas for drag-and-drop */}
      {onDropOnPersona && personas.slice(0, 4).map((persona, index) => {
        const pos = deskPositions[index];
        // Convert canvas coordinates to actual screen coordinates
        // Desk is positioned at pos.x, pos.y (center of desk)
        const x = canvasScale.offsetX + (pos.x * canvasScale.scale);
        const y = canvasScale.offsetY + (pos.y * canvasScale.scale);
        // Drop zone size matches desk size: 140x64, scaled
        const width = 140 * canvasScale.scale;
        const height = 64 * canvasScale.scale;
        
        return (
          <div
            key={persona.id}
            className="absolute pointer-events-auto"
            style={{
              left: `${x}px`,
              top: `${y}px`,
              width: `${width}px`,
              height: `${height}px`,
              transform: 'translate(-50%, -50%)',
              zIndex: 10000, // Very high z-index to be above canvas
              position: 'absolute',
            }}
            onDragEnter={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setDraggedOverPersona(persona.id);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.dataTransfer.dropEffect = 'move';
              // Keep the state set while dragging over
              if (draggedOverPersona !== persona.id) {
                setDraggedOverPersona(persona.id);
              }
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              // Only clear if we're actually leaving the drop zone (not entering a child)
              const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
              const clientX = e.clientX;
              const clientY = e.clientY;
              if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
                setDraggedOverPersona(null);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setDraggedOverPersona(null);
              const taskId = e.dataTransfer.getData('text/plain');
              if (taskId && onDropOnPersona) {
                onDropOnPersona(taskId, persona.id);
              }
            }}
          >
            {draggedOverPersona === persona.id && (
              <div className="absolute inset-0 border-4 border-[#d4a574] bg-[#d4a574]/20 pointer-events-none flex items-center justify-center z-50" style={{ boxShadow: '0 0 20px rgba(212, 165, 116, 0.5)' }}>
                <div className="text-[#d4a574] font-mono font-bold text-sm bg-[#2a1f1b]/90 px-3 py-1 rounded border-2 border-[#d4a574]">
                  Drop on {persona.name}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Safe addChild wrapper
function safeAddChild(stage: PIXI.Container, child: PIXI.DisplayObject | null) {
  if (child && child !== null) {
    try {
      stage.addChild(child);
    } catch (e) {
      console.error('Error adding child to stage:', e);
    }
  }
}

function updateOfficeState(
  tasks: Task[],
  personas: Persona[],
  scene: { personaSprites: Map<string, any>; doneCountText: PIXI.Text | null; postman: any },
  inboxCount: number,
  dayStartedAt?: string | null
) {
  const doneCount = tasks.filter(t => t.status === 'done').length;
  
  // Update done count
  if (scene.doneCountText) {
    scene.doneCountText.text = `Done: ${doneCount}`;
  }
  
  // Postman logic: Only appears when actively delivering (triggered by queuePostmanDelivery)
  // Don't auto-show postman just because inbox has items - that's confusing!
  // Postman will appear when tasks are actually triaged and assigned
  
  // Update each persona
  personas.forEach(persona => {
    const personaData = scene.personaSprites.get(persona.id);
    if (!personaData) return;
    
    const { bubble, queueText, sprite, taskPile, priorityFlag } = personaData;
    
    // Hide personas if day hasn't started
    if (!dayStartedAt) {
      sprite.visible = false;
      bubble.hide();
      queueText.visible = false;
      if (taskPile) taskPile.visible = false;
      if (priorityFlag) priorityFlag.visible = false;
      return;
    }
    
    // Show personas when day is active
    sprite.visible = true;
    queueText.visible = true;
    if (taskPile) taskPile.visible = true;
    
    // Get task stats - FIXED: Separate queued from working!
    const personaTasks = tasks.filter(t => t.personaId === persona.id);
    const workingTask = personaTasks.find(t => t.status === 'working');
    const queuedTasks = personaTasks.filter(t => t.status === 'queued');
    const queuedCount = queuedTasks.length; // Only queued, NOT working!
    const overdueTasks = personaTasks.filter(t => isTaskOverdue(t)).length;
    
    // Update working state for animation
    personaData.isWorking = !!workingTask;
    
    // Dynamic speech bubbles - only show for meaningful states
    if (workingTask && queuedCount > 4) {
      // Working on something AND has a big queue waiting
      bubble.children[1].text = '😰 So much to do!';
      bubble.show();
    } else if (workingTask) {
      // Just working on current task
      const taskText = workingTask.title.length > 15 
        ? workingTask.title.substring(0, 15) + '...' 
        : workingTask.title;
      bubble.children[1].text = `✅ ${taskText}`;
      bubble.show();
    } else if (overdueTasks > 0) {
      // Has overdue tasks but not working
      bubble.children[1].text = '⚠️ Overdue tasks!';
      bubble.show();
    } else if (queuedCount > 4) {
      // Lots in queue but not working yet
      bubble.children[1].text = '😓 Need help!';
      bubble.show();
    } else {
      // Default: hide speech bubble (don't show "nothing to do" - it's noisy)
      bubble.hide();
    }
    
    // Update queue count display (FIXED: only shows queued tasks)
    queueText.text = `Queue: ${queuedCount}`;
    
    // Update visual task pile (FIXED: only shows queued tasks, not working task)
    if (taskPile) {
      taskPile.removeChildren();
      for (let i = 0; i < Math.min(queuedCount, 5); i++) {
        const card = new PIXI.Graphics();
        card.beginFill(0xf5f0e6);
        card.lineStyle(1, 0x6b5b4f, 1);
        card.drawRect(0, 0, 12, 16);
        card.endFill();
        card.x = i * 2;
        card.y = -i * 2;
        taskPile.addChild(card);
      }
    }
    
    // Update priority flag (NEW!)
    if (priorityFlag) {
      // Find highest priority task (working OR queued)
      const activeTasks = personaTasks.filter(t => t.status === 'working' || t.status === 'queued');
      const highPriorityTask = activeTasks.find(t => t.priority === 'high');
      const mediumPriorityTask = activeTasks.find(t => t.priority === 'medium');
      
      if (highPriorityTask) {
        // High priority: RED flag
        priorityFlag.visible = true;
        const flag = priorityFlag.children[1] as PIXI.Graphics;
        flag.clear();
        flag.beginFill(0xff4444); // Bright red
        flag.moveTo(3, 0);
        flag.lineTo(20, 5);
        flag.lineTo(3, 10);
        flag.endFill();
      } else if (mediumPriorityTask) {
        // Medium priority: YELLOW flag
        priorityFlag.visible = true;
        const flag = priorityFlag.children[1] as PIXI.Graphics;
        flag.clear();
        flag.beginFill(0xffaa00); // Orange/yellow
        flag.moveTo(3, 0);
        flag.lineTo(20, 5);
        flag.lineTo(3, 10);
        flag.endFill();
      } else {
        // No high/medium priority tasks: hide flag
        priorityFlag.visible = false;
      }
    }
  });
}

function buildScene(
  app: PIXI.Application, 
  personas: Persona[],
  scene: { personaSprites: Map<string, any>; doneCountText: PIXI.Text | null; officeContainer: PIXI.Container | null; meetingRoomContainer: PIXI.Container | null },
  onPersonaClick?: (persona: Persona) => void,
  dayStartedAt?: string | null
) {
  // Create office container to hold all office elements
  const officeContainer = new PIXI.Container();
  officeContainer.sortableChildren = true; // Enable z-index sorting!
  scene.officeContainer = officeContainer;
  
  // Add floor tiles FIRST (lowest z-index, should be at bottom)
  // For now, use a simple Graphics rectangle as floor (TilingSprite has rendering issues in PIXI v8)
  const floor = new PIXI.Graphics();
  floor.rect(30, 80, W - 60, H - 100).fill(0xc7bea8); // Beige color matching tile texture
  // Add some tile-like pattern with lines
  floor.setStrokeStyle({ width: 1, color: 0xa89f8c });
  // Draw grid lines to simulate tiles
  const tileWidth = 32;
  const tileHeight = 16;
  for (let x = 30; x < W - 30; x += tileWidth) {
    floor.moveTo(x, 80);
    floor.lineTo(x, H - 20);
  }
  for (let y = 80; y < H - 20; y += tileHeight) {
    floor.moveTo(30, y);
    floor.lineTo(W - 30, y);
  }
  floor.zIndex = -1; // Floor should be at the very bottom
  floor.visible = true;
  floor.alpha = 1;
  officeContainer.addChild(floor);
  // Move floor to the back of the container to ensure it renders first
  officeContainer.setChildIndex(floor, 0);
  console.log('✅ Floor tiles added to scene at z-index -1, position:', { 
    x: floor.x, 
    y: floor.y, 
    width: W - 60, 
    height: H - 100,
    visible: floor.visible,
    alpha: floor.alpha,
    zIndex: floor.zIndex,
    parent: floor.parent?.constructor.name,
    inContainer: officeContainer.children.includes(floor),
    containerIndex: officeContainer.getChildIndex(floor)
  });
  
  // Build meeting room (will be added to stage later, on top)
  const meetingRoom = new PIXI.Container();
  meetingRoom.visible = false;
  scene.meetingRoomContainer = meetingRoom;
  
  // Meeting room background
  const bg = new PIXI.Graphics();
  bg.rect(0, 0, W, H).fill(0x2b2b2b);
  meetingRoom.addChild(bg);
  
  // Floor
  const meetingFloor = new PIXI.Graphics();
  meetingFloor.rect(0, 280, W, H - 280).fill(0x6b5b4f);
  meetingRoom.addChild(meetingFloor);
  
  // Walls
  const wall = new PIXI.Graphics();
  wall.rect(0, 0, W, 280).fill(0x3b2f2a);
  meetingRoom.addChild(wall);
  
  // Wall trim
  const trim = new PIXI.Graphics();
  trim.rect(0, 278, W, 4).fill(0x4a3a34);
  meetingRoom.addChild(trim);
  
  // Door (left)
  const door = new PIXI.Graphics();
  door.roundRect(40, 150, 70, 130, 4).fill(0x2a1f1b);
  door.circle(95, 215, 6).fill(0x8b7355);
  meetingRoom.addChild(door);
  
  // Window (right)
  const window1 = new PIXI.Graphics();
  window1.rect(0, 0, 120, 90).fill(0x87ceeb);
  window1.setStrokeStyle({ width: 5, color: 0x2a1f1b });
  window1.moveTo(60, 0);
  window1.lineTo(60, 90);
  window1.moveTo(0, 45);
  window1.lineTo(120, 45);
  window1.x = 820;
  window1.y = 80;
  meetingRoom.addChild(window1);
  
  // Conference table
  const table = new PIXI.Graphics();
  table.beginFill(0x4a3a34);
  table.drawRoundedRect(300, 300, 360, 160, 8);
  table.endFill();
  // Table highlight
  table.beginFill(0x5a4a44);
  table.drawRoundedRect(310, 305, 340, 18, 4);
  table.endFill();
  meetingRoom.addChild(table);
  
  // Coffee & donuts
  const coffeeX = 450;
  const coffeeY = 350;
  const coffee = new PIXI.Graphics();
  coffee.beginFill(0x3a2f2a);
  coffee.drawRect(0, 0, 25, 35);
  coffee.endFill();
  coffee.beginFill(0x2a1f1b);
  coffee.drawRect(0, -3, 25, 5);
  coffee.endFill();
  coffee.x = coffeeX;
  coffee.y = coffeeY;
  meetingRoom.addChild(coffee);
  
  // Donuts
  for (let i = 0; i < 5; i++) {
    const donut = new PIXI.Graphics();
    const colors = [0xd4886b, 0xf5c4a0, 0x8b6f47, 0xffd700, 0xff69b4];
    donut.beginFill(colors[i]);
    donut.circle(0, 0, 9);
    donut.endFill();
    donut.beginFill(0x4a3d32);
    donut.circle(0, 0, 3);
    donut.endFill();
    donut.x = 500 + i * 20;
    donut.y = 360 + Math.sin(i) * 6;
    meetingRoom.addChild(donut);
  }
  
  // Title
  const title = new PIXI.Text({
    text: '🎪 DAILY STANDUP MEETING',
    style: {
      fontFamily: 'monospace',
      fontSize: 28,
      fill: 0xd4a574,
      fontWeight: 'bold',
    }
  });
  title.x = W / 2 - 200;
  title.y = 30;
  meetingRoom.addChild(title);
  
  // Subtitle
  const subtitle = new PIXI.Text({
    text: '"Let\'s sync up, team! ☕🍩"',
    style: {
      fontFamily: 'monospace',
      fontSize: 16,
      fill: 0xd4a574,
    }
  });
  subtitle.x = W / 2 - 120;
  subtitle.y = 65;
  meetingRoom.addChild(subtitle);
  
  // TV (wall-mounted, top-left area)
  const tvFrame = new PIXI.Graphics();
  tvFrame.beginFill(0x2a2a2a);
  tvFrame.drawRoundedRect(160, 100, 100, 75, 4);
  tvFrame.endFill();
  meetingRoom.addChild(tvFrame);
  
  // TV screen (with funny content)
  const tvScreen = new PIXI.Graphics();
  tvScreen.beginFill(0x87ceeb); // Blue screen
  tvScreen.drawRect(165, 105, 90, 55);
  tvScreen.endFill();
  meetingRoom.addChild(tvScreen);
  
  // TV content - productivity chart going DOWN 📉
  const tvChart = new PIXI.Graphics();
  tvChart.lineStyle(3, 0xff4444);
  tvChart.moveTo(170, 120);
  tvChart.lineTo(185, 125);
  tvChart.lineTo(200, 135);
  tvChart.lineTo(215, 145);
  tvChart.lineTo(230, 150);
  tvChart.lineTo(245, 155);
  meetingRoom.addChild(tvChart);
  
  // TV label
  const tvLabel = new PIXI.Text({
    text: 'PRODUCTIVITY',
    style: {
      fontFamily: 'monospace',
      fontSize: 8,
      fill: 0x2a2a2a,
      fontWeight: 'bold',
    }
  });
  tvLabel.x = 172;
  tvLabel.y = 108;
  meetingRoom.addChild(tvLabel);
  
  // TV emoji
  const tvEmoji = new PIXI.Text({
    text: '📉😅',
    style: {
      fontFamily: 'monospace',
      fontSize: 14,
    }
  });
  tvEmoji.x = 230;
  tvEmoji.y = 140;
  meetingRoom.addChild(tvEmoji);
  
  // Whiteboard (on the right wall)
  const whiteboard = new PIXI.Graphics();
  whiteboard.beginFill(0xf5f5f5);
  whiteboard.drawRoundedRect(700, 100, 140, 100, 4);
  whiteboard.endFill();
  // Frame
  whiteboard.lineStyle(3, 0x3a3a3a);
  whiteboard.drawRoundedRect(700, 100, 140, 100, 4);
  meetingRoom.addChild(whiteboard);
  
  // Whiteboard content - funny scribbles
  const wbContent = new PIXI.Graphics();
  
  // "TODO" title
  wbContent.setStrokeStyle({ width: 2, color: 0x2a2a2a });
  const todoText = new PIXI.Text({
    text: 'TODO:',
    style: {
      fontFamily: 'monospace',
      fontSize: 12,
      fill: 0x2a2a2a,
      fontWeight: 'bold',
    }
  });
  todoText.x = 710;
  todoText.y = 108;
  meetingRoom.addChild(todoText);
  
  // Checkboxes with funny items
  const items = [
    { text: '☐ Fix bugs', x: 710, y: 128 },
    { text: '☑ Have coffee', x: 710, y: 145 },
    { text: '☑ More coffee', x: 710, y: 162 },
    { text: '☐ ???', x: 710, y: 179 },
  ];
  
  items.forEach(item => {
    const itemText = new PIXI.Text({
      text: item.text,
      style: {
        fontFamily: 'monospace',
        fontSize: 10,
        fill: item.text.includes('☑') ? 0x888888 : 0x2a2a2a,
      }
    });
    itemText.x = item.x;
    itemText.y = item.y;
    meetingRoom.addChild(itemText);
  });
  
  // Doodle in corner - stick figure doing nothing
  wbContent.lineStyle(2, 0x4a4a4a);
  // Head
  wbContent.circle(820, 120, 5);
  // Body
  wbContent.moveTo(820, 125);
  wbContent.lineTo(820, 135);
  // Arms (waving)
  wbContent.moveTo(820, 128);
  wbContent.lineTo(815, 132);
  wbContent.moveTo(820, 128);
  wbContent.lineTo(825, 125);
  // Legs
  wbContent.moveTo(820, 135);
  wbContent.lineTo(815, 142);
  wbContent.moveTo(820, 135);
  wbContent.lineTo(825, 142);
  meetingRoom.addChild(wbContent);
  
  // Speech bubble from stick figure
  const bubble = new PIXI.Text({
    text: 'Help!',
    style: {
      fontFamily: 'monospace',
      fontSize: 8,
      fill: 0x2a2a2a,
    }
  });
  bubble.x = 798;
  bubble.y = 112;
  meetingRoom.addChild(bubble);
  
  // Add office first, then meeting room on top
  app.stage.addChild(officeContainer);
  app.stage.addChild(meetingRoom);
  
  // Verify officeContainer is on stage and has children
  const floorChild = officeContainer.children.find(c => (c as any).zIndex === -1 || (c as any).zIndex === 0);
  console.log('🔍 Office container on stage:', {
    onStage: app.stage.children.includes(officeContainer),
    childCount: officeContainer.children.length,
    floorChild: floorChild ? { type: floorChild.constructor.name, zIndex: (floorChild as any).zIndex, visible: floorChild.visible } : undefined,
    allChildren: officeContainer.children.map(c => ({ type: c.constructor.name, zIndex: (c as any).zIndex }))
  });
  
  // Top wall strip (dark brown) - OFFICE - expanded
  const officeWall = new PIXI.Graphics();
  officeWall.beginFill(0x3b2f2a);
  officeWall.drawRect(30, 20, W - 60, 50);
  officeWall.endFill();
  officeWall.zIndex = 10; // Above floor
  officeContainer.addChild(officeWall);

  // Wall trim (thin highlight)
  const wallTrim = new PIXI.Graphics();
  wallTrim.beginFill(0x4a3a34);
  wallTrim.drawRect(30, 68, W - 60, 3);
  wallTrim.endFill();
  wallTrim.zIndex = 11; // Above wall
  officeContainer.addChild(wallTrim);

  // Wall decorations (shelves/panels) - repositioned for larger canvas
  const shelf1 = new PIXI.Graphics();
  shelf1.beginFill(0x2a1f1b);
  shelf1.drawRect(80, 30, 140, 10);
  shelf1.endFill();
  officeContainer.addChild(shelf1);

  const shelf2 = new PIXI.Graphics();
  shelf2.beginFill(0x2a1f1b);
  shelf2.drawRect(W - 220, 30, 140, 10);
  shelf2.endFill();
  officeContainer.addChild(shelf2);

  // Simple cabinet panels on wall strip - spread across wider wall
  const panelColor = 0x2f241f;
  const numPanels = 8;
  const panelWidth = 100;
  const totalPanelsWidth = numPanels * panelWidth + (numPanels - 1) * 20;
  const startX = (W - totalPanelsWidth) / 2;
  for (let i = 0; i < numPanels; i++) {
    const panel = new PIXI.Graphics();
    panel.beginFill(panelColor);
    panel.drawRect(startX + i * 120, 28, panelWidth, 38);
    panel.endFill();
    panel.lineStyle(1, 0x1c1512, 1);
    panel.drawRect(180 + i * 110, 24, 90, 32);
    // Small handle
    panel.beginFill(0x6b5b4f);
    panel.drawRect(220 + i * 110, 38, 6, 2);
    panel.endFill();
    officeContainer.addChild(panel);
  }

  // Add background elements (windows, clock) - BEFORE desks
  addBackgroundElements(app, officeContainer);

  // Add floor decorations/scatter items ("Muster") - AFTER floor, BEFORE desks
  addFloorDecorations(app, officeContainer);
  
  // Ensure floor decorations are above floor but below desks
  officeContainer.children.forEach((child) => {
    // Floor decorations are Graphics objects added after floor
    // Set z-index to 1 (above floor at 0, below desks at 20+)
    if (child.constructor.name === 'Graphics' && (child as any).zIndex === undefined) {
      // Check if it's likely a floor decoration (small items)
      const bounds = child.getBounds();
      if (bounds.width < 50 && bounds.height < 50) {
        (child as any).zIndex = 1;
      }
    }
  });

  // Stations (desks)
  // Position desks based on personas (up to 4)
  const deskPositions = [
    { x: 180, y: 200 },  // Top left
    { x: 820, y: 200 },  // Top right
    { x: 180, y: 440 },  // Bottom left
    { x: 820, y: 440 },  // Bottom right
  ];

  const stationSprites: Record<string, any> = {};

  for (let i = 0; i < Math.min(personas.length, 4); i++) {
    const persona = personas[i];
    const pos = deskPositions[i];
    const s = { id: persona.id, name: persona.name, icon: persona.icon, ...pos };
    
    try {
      // Add cubicle walls/partitions around the desk
      const cubicle = new PIXI.Graphics();
      cubicle.zIndex = 10; // Behind personas
      
      // Left wall
      cubicle.beginFill(0x8b7355);
      cubicle.drawRect(s.x - 20, s.y - 20, 8, 100);
      cubicle.endFill();
      // Wall highlight
      cubicle.beginFill(0x9b8365);
      cubicle.drawRect(s.x - 19, s.y - 19, 2, 98);
      cubicle.endFill();
      
      // Right wall
      cubicle.beginFill(0x8b7355);
      cubicle.drawRect(s.x + 152, s.y - 20, 8, 100);
      cubicle.endFill();
      // Wall highlight
      cubicle.beginFill(0x9b8365);
      cubicle.drawRect(s.x + 153, s.y - 19, 2, 98);
      cubicle.endFill();
      
      // Back wall (partial, for depth)
      cubicle.beginFill(0x8b7355);
      cubicle.drawRect(s.x - 12, s.y - 20, 164, 8);
      cubicle.endFill();
      // Wall highlight
      cubicle.beginFill(0x9b8365);
      cubicle.drawRect(s.x - 11, s.y - 19, 162, 2);
      cubicle.endFill();
      
      // Add a little pin board texture on back wall
      const pinboard = new PIXI.Graphics();
      pinboard.zIndex = 10;
      pinboard.beginFill(0xa0826d);
      pinboard.drawRect(s.x + 10, s.y - 15, 60, 40);
      pinboard.endFill();
      // Pin board frame
      pinboard.lineStyle(1, 0x6b5b4f);
      pinboard.drawRect(s.x + 10, s.y - 15, 60, 40);
      
      // Add some "sticky notes" on pinboard
      const stickyColors = [0xffeb3b, 0xff9800, 0x4caf50, 0x03a9f4];
      for (let i = 0; i < 3; i++) {
        pinboard.beginFill(stickyColors[i]);
        pinboard.drawRect(s.x + 15 + i * 18, s.y - 10, 14, 14);
        pinboard.endFill();
      }
      
      // Add hover area for clickability (behind everything)
      const hoverArea = new PIXI.Graphics();
      hoverArea.zIndex = 5;
      hoverArea.beginFill(0xffffff, 0.01); // Almost invisible
      hoverArea.drawRect(s.x - 15, s.y - 25, 170, 110);
      hoverArea.endFill();
      hoverArea.interactive = true;
      hoverArea.cursor = 'pointer';
      hoverArea.on('pointerover', () => {
        // Slight highlight on hover
        hoverArea.clear();
        hoverArea.beginFill(0xffd700, 0.15);
        hoverArea.drawRect(s.x - 15, s.y - 25, 170, 110);
        hoverArea.endFill();
      });
      hoverArea.on('pointerout', () => {
        hoverArea.clear();
        hoverArea.beginFill(0xffffff, 0.01);
        hoverArea.drawRect(s.x - 15, s.y - 25, 170, 110);
        hoverArea.endFill();
      });
      hoverArea.on('pointerdown', () => {
        if (onPersonaClick) {
          const persona = personas[i];
          onPersonaClick(persona);
        }
      });
      
      officeContainer.addChild(hoverArea);
      officeContainer.addChild(cubicle);
      officeContainer.addChild(pinboard);
      
      const desk = makeDesk(app);
      if (!desk) {
        console.error('Failed to create desk for', persona.name);
        continue;
      }
      desk.x = s.x;
      desk.y = s.y;
      desk.zIndex = 20; // Desk should be behind personas (100) but in front of walls (10)
      officeContainer.addChild(desk);

      // Label removed - now using nameplate on cubicle wall

      // Desk nameplate plaque (on the front wall of cubicle)
      const plaque = new PIXI.Graphics();
      plaque.beginFill(0x2a1f1b);
      plaque.drawRoundedRect(0, 0, 120, 18, 3);
      plaque.endFill();
      plaque.lineStyle(2, 0xd4a574, 1);
      plaque.drawRoundedRect(0, 0, 120, 18, 3);
      plaque.x = s.x - 10;
      plaque.y = s.y - 35;
      plaque.zIndex = 15; // Nameplate on wall
      officeContainer.addChild(plaque);
      
      // Nameplate text
      const nameText = new PIXI.Text({
        text: s.name,
        style: {
          fontFamily: 'monospace',
          fontSize: 12,
          fill: 0xd4a574,
          fontWeight: 'bold',
        }
      });
      nameText.x = s.x + 50 - nameText.width / 2;
      nameText.y = s.y - 32;
      nameText.zIndex = 16; // Text on top of plaque
      officeContainer.addChild(nameText);

      stationSprites[persona.id] = { desk, pos: { x: s.x, y: s.y }, index: i };
    } catch (e) {
      console.error('Error creating station:', s.id, e);
    }
  }

  // Personas (characters) - reuse personas from props
  const personaColors = [0x3b6aa3, 0x2d5d3a, 0x8b4e8c, 0xc95a3f]; // Blue, Green, Purple, Orange

  for (let i = 0; i < Math.min(personas.length, 4); i++) {
    const p = personas[i];
    const color = personaColors[i];
    try {
      const sprite = makePersona(app, color);
      if (!sprite) {
        console.error('Failed to create sprite for', p.name);
        continue;
      }
      const station = stationSprites[p.id];
      if (!station) {
        console.error('Station not found for', p.name, 'with ID:', p.id);
        continue;
      }
      const baseX = station.pos.x + 10;
      const baseY = station.pos.y - 20; // Adjusted to fit in cubicle better
      sprite.x = baseX;
      sprite.y = baseY;
      sprite.interactive = true;
      sprite.cursor = 'pointer';
      sprite.zIndex = 100; // Make sure persona is on top!
      officeContainer.addChild(sprite);
      
      // Make sprite clickable
      sprite.on('pointerdown', () => {
        if (onPersonaClick) {
          onPersonaClick(p);
        }
      });
      
      // Create speech bubble for this persona
      const bubble = speechBubble('Working...');
      bubble.x = sprite.x + 20;
      bubble.y = baseY - 30;
      bubble.zIndex = 110; // Speech bubble above personas
      officeContainer.addChild(bubble);
      bubble.hide();
      
      // Create queue count text
      const queueText = new PIXI.Text({
        text: 'Queue: 0',
        style: {
          fontFamily: 'monospace',
          fontSize: 12,
          fill: 0xd4a574,
        }
      });
      queueText.x = station.pos.x + 5;
      queueText.y = station.pos.y + 80;
      queueText.zIndex = 40; // Queue text on desk
      officeContainer.addChild(queueText);
      
      // Create task pile container (visual stack of cards on desk)
      const taskPile = new PIXI.Container();
      taskPile.x = station.pos.x + 100;
      taskPile.y = station.pos.y + 40;
      taskPile.zIndex = 30; // Task pile on desk, still behind personas
      officeContainer.addChild(taskPile);
      
      // Create priority indicator (flag)
      const priorityFlag = new PIXI.Container();
      priorityFlag.zIndex = 25; // Below personas, above desk
      
      // Flag pole
      const pole = new PIXI.Graphics();
      pole.beginFill(0x3a2f2a);
      pole.drawRect(0, 0, 3, 35);
      pole.endFill();
      priorityFlag.addChild(pole);
      
      // Flag itself (will change color based on priority)
      const flag = new PIXI.Graphics();
      flag.beginFill(0xff4444); // Red by default (high priority)
      flag.moveTo(3, 0);
      flag.lineTo(20, 5);
      flag.lineTo(3, 10);
      flag.endFill();
      priorityFlag.addChild(flag);
      
      priorityFlag.x = station.pos.x + 130;
      priorityFlag.y = station.pos.y + 10;
      priorityFlag.visible = false; // Hidden by default
      officeContainer.addChild(priorityFlag);
      
      // Set initial visibility based on day status
      if (!dayStartedAt) {
        sprite.visible = false;
        bubble.hide();
        queueText.visible = false;
        taskPile.visible = false;
        priorityFlag.visible = false;
      }
      
      // Store in scene ref for updates (with animation data)
      scene.personaSprites.set(p.id, { 
        sprite, 
        bubble, 
        queueText, 
        station,
        baseY,
        animOffset: Math.random() * Math.PI * 2, // Random phase for variety
        isWorking: false,
        deskX: station.pos.x,
        deskY: station.pos.y,
        taskPile,
        priorityFlag,
        baseX,
        targetX: baseX,
        targetY: baseY,
        currentX: baseX,
        currentY: baseY,
      });
    } catch (e) {
      console.error('Error creating persona:', p.id, e);
    }
  }

  // Clock display (top-left)
  const clockText = new PIXI.Text({
    text: '00:00:00',
    style: {
      fontFamily: 'monospace',
      fontSize: 24,
      fill: 0xd4a574,
      fontWeight: 'bold',
    }
  });
  clockText.x = 50;
  clockText.y = 35;
  officeContainer.addChild(clockText);
  scene.clockText = clockText;

  // Done count display
  const doneText = new PIXI.Text({
    text: 'Done: 0',
    style: {
      fontFamily: 'monospace',
      fontSize: 16,
      fill: 0xd4a574,
      fontWeight: 'bold',
    }
  });
  doneText.x = W - 200;
  doneText.y = 40;
  officeContainer.addChild(doneText);
  scene.doneCountText = doneText;
  
  // Postman character
  const postmanSprite = makePostman(app);
  if (postmanSprite) {
    postmanSprite.x = -50; // Start off-screen
    postmanSprite.y = 100;
    officeContainer.addChild(postmanSprite);
    
    // Container for holding multiple cards
    const holdingCards = new PIXI.Container();
    officeContainer.addChild(holdingCards);
    
    scene.postman = {
      sprite: postmanSprite,
      targetX: -50,
      currentX: -50,
      visible: false,
      state: 'idle',
      deliveryQueue: [],
      currentDeliveryIndex: 0,
      holdingCards,
    };
  }

  // Add plants - LAST so they appear on top
  addPlants(app, officeContainer);
  
  // Add office cat!
  const catSprite = makeOfficeCat(app);
  if (catSprite) {
    catSprite.x = 500;
    catSprite.y = 300;
    officeContainer.addChild(catSprite);
    
    scene.pet = {
      sprite: catSprite,
      targetX: 500,
      targetY: 300,
      currentX: 500,
      currentY: 300,
      waitTime: 0,
    };
  }
}

function makeFloorTileTexture(app: PIXI.Application): PIXI.Texture {
  const g = new PIXI.Graphics();

  // base tile (redesigned)
  g.rect(0, 0, 32, 16).fill(0xc7bea8); // beige base

  // border lines (subtle)
  g.setStrokeStyle({ width: 1, color: 0xa89f8c });
  g.rect(0, 0, 32, 16);

  // tile split variation
  g.setStrokeStyle({ width: 1, color: 0xb6ad9a });
  g.moveTo(0, 8);
  g.lineTo(32, 8);

  // corner chip
  g.setStrokeStyle({ width: 1, color: 0x9b927f });
  g.moveTo(2, 2);
  g.lineTo(6, 2);
  g.lineTo(6, 4);

  // subtle specks
  g.rect(10, 3, 1, 1).fill(0xbab19e);
  g.rect(22, 11, 1, 1).fill(0xbab19e);
  g.rect(18, 6, 1, 1).fill(0xbab19e);

  const texture = app.renderer.generateTexture(g);
  if (!texture || !texture.source) {
    // Fallback to a simple texture if generation fails
    return PIXI.Texture.EMPTY;
  }
  texture.source.scaleMode = 'nearest';
  return texture;
}

function makeDesk(app: PIXI.Application, w = 140, h = 64): PIXI.Sprite | null {
  try {
    const g = new PIXI.Graphics();

  // shadow base
  g.beginFill(0x4a3a34);
  g.drawRoundedRect(0, 6, w, h, 6);
  g.endFill();

  // top
  g.beginFill(0x6a5246);
  g.drawRoundedRect(0, 0, w, h, 6);
  g.endFill();

  // outline
  g.lineStyle(2, 0x2a1f1b, 1);
  g.drawRoundedRect(0, 0, w, h, 6);

  // simple props: monitor block
  g.beginFill(0x2e3a4a);
  g.drawRect(14, 14, 44, 24);
  g.endFill();

  // books
  g.beginFill(0xa33b3b);
  g.drawRect(w - 34, 12, 10, 30);
  g.endFill();
  g.beginFill(0x3b6aa3);
  g.drawRect(w - 22, 12, 10, 30);
  g.endFill();

  // clipboard
  g.beginFill(0xd9c7a6);
  g.drawRect(70, 10, 16, 22);
  g.endFill();
  g.lineStyle(1, 0xb8a789, 1);
  g.drawRect(70, 10, 16, 22);
  g.beginFill(0x6b5b4f);
  g.drawRect(74, 8, 8, 4);
  g.endFill();

  // coffee cup
  g.beginFill(0xf1f1f1);
  g.drawRect(30, 42, 10, 8);
  g.endFill();
  g.lineStyle(1, 0xb0b0b0, 1);
  g.drawRect(30, 42, 10, 8);
  g.beginFill(0xb0b0b0);
  g.drawRect(40, 44, 3, 4);
  g.endFill();

  // small papers
  g.beginFill(0xf5f0e6);
  g.drawRect(50, 36, 12, 8);
  g.endFill();
  g.lineStyle(1, 0xcfc7b7, 1);
  g.drawRect(50, 36, 12, 8);

    const texture = app.renderer.generateTexture(g);
    if (!texture || !texture.source) {
      // Fallback if texture generation fails
      const fallback = new PIXI.Graphics();
      fallback.beginFill(0x6a5246);
      fallback.drawRect(0, 0, w, h);
      fallback.endFill();
      const fallbackTexture = app.renderer.generateTexture(fallback);
      if (!fallbackTexture) {
        console.error('Failed to generate fallback desk texture');
        return null;
      }
      return new PIXI.Sprite(fallbackTexture);
    }
    texture.source.scaleMode = 'nearest';
    const sprite = new PIXI.Sprite(texture);
    if (!sprite) {
      console.error('Failed to create desk sprite');
      return null;
    }
    return sprite;
  } catch (e) {
    console.error('Error creating desk:', e);
    return null;
  }
}

function stationLabel(text: string): PIXI.Text {
  const t = new PIXI.Text({
    text: text,
    style: {
      fontFamily: 'monospace',
      fontSize: 14,
      fill: 0xe7e1d2,
    }
  });
  t.anchor.set(0.5, 0);
  return t;
}

function makeOfficeCat(app: PIXI.Application): PIXI.Sprite {
  const g = new PIXI.Graphics();

  // Body
  g.beginFill(0xff8833);
  g.drawEllipse(0, 0, 10, 8);
  g.endFill();
  
  // Head
  g.beginFill(0xff8833);
  g.circle(-8, -6, 6);
  g.endFill();
  
  // Ears
  g.beginFill(0xff8833);
  g.moveTo(-12, -10);
  g.lineTo(-14, -14);
  g.lineTo(-10, -12);
  g.endFill();
  
  g.beginFill(0xff8833);
  g.moveTo(-4, -10);
  g.lineTo(-2, -14);
  g.lineTo(-6, -12);
  g.endFill();
  
  // Eyes
  g.beginFill(0x000000);
  g.circle(-10, -7, 1);
  g.circle(-6, -7, 1);
  g.endFill();
  
  // Nose
  g.beginFill(0xff6666);
  g.circle(-8, -5, 1);
  g.endFill();
  
  // Tail
  g.lineStyle(3, 0xff8833);
  g.moveTo(10, 0);
  g.bezierCurveTo(15, -5, 18, -8, 20, -10);
  
  // Whiskers
  g.lineStyle(1, 0x000000);
  g.moveTo(-8, -5);
  g.lineTo(-14, -6);
  g.moveTo(-8, -5);
  g.lineTo(-14, -4);
  g.moveTo(-8, -5);
  g.lineTo(-2, -6);
  g.moveTo(-8, -5);
  g.lineTo(-2, -4);

  try {
    const texture = app.renderer.generateTexture(g);
    if (!texture || !texture.source) {
      return null as any;
    }
    texture.source.scaleMode = 'nearest';
    const sprite = new PIXI.Sprite(texture);
    sprite.scale.set(1.5);
    return sprite;
  } catch (e) {
    console.error('Error creating cat:', e);
    return null as any;
  }
}

function makePostman(app: PIXI.Application): PIXI.Sprite {
  const g = new PIXI.Graphics();

  // Hat
  g.beginFill(0x1a3c6e);
  g.drawRect(6, 0, 12, 6);
  g.endFill();
  
  // Head
  g.beginFill(0xd9b38c);
  g.drawRect(7, 6, 10, 8);
  g.endFill();

  // Uniform (postal blue)
  g.beginFill(0x2c5f9e);
  g.drawRect(5, 14, 14, 12);
  g.endFill();
  
  // Mail bag
  g.beginFill(0x8b6f47);
  g.drawRect(14, 16, 6, 8);
  g.endFill();

  // Legs
  g.beginFill(0x2a2a2a);
  g.drawRect(7, 26, 4, 6);
  g.drawRect(13, 26, 4, 6);
  g.endFill();

  try {
    const texture = app.renderer.generateTexture(g);
    if (!texture || !texture.source) {
      return null as any;
    }
    texture.source.scaleMode = 'nearest';
    const sprite = new PIXI.Sprite(texture);
    sprite.scale.set(2);
    return sprite;
  } catch (e) {
    console.error('Error creating postman:', e);
    return null as any;
  }
}

function makePersona(app: PIXI.Application, shirt = 0x3b6aa3): PIXI.Sprite {
  const g = new PIXI.Graphics();

  // head (rounder)
  g.beginFill(0xd9b38c);
  g.drawRoundedRect(6, 0, 12, 12, 2);
  g.endFill();

  // hair (stylish)
  g.beginFill(0x1f1f1f);
  g.drawRoundedRect(6, 0, 12, 5, 1);
  g.endFill();
  
  // Hair detail
  g.beginFill(0x0f0f0f);
  g.drawRect(8, 1, 2, 3);
  g.drawRect(14, 1, 2, 3);
  g.endFill();

  // eyes
  g.beginFill(0x2a2a2a);
  g.drawRect(9, 5, 2, 2);
  g.drawRect(13, 5, 2, 2);
  g.endFill();
  
  // Eye whites
  g.beginFill(0xffffff);
  g.drawRect(9, 5, 1, 1);
  g.drawRect(13, 5, 1, 1);
  g.endFill();

  // smile
  g.lineStyle(1, 0x2a2a2a);
  g.moveTo(9, 9);
  g.lineTo(11, 10);
  g.lineTo(13, 10);
  g.lineTo(15, 9);

  // body (with collar)
  g.beginFill(shirt);
  g.drawRect(5, 12, 14, 14);
  g.endFill();
  
  // Collar
  g.beginFill(0xffffff);
  g.drawRect(8, 12, 8, 3);
  g.endFill();
  
  // Buttons
  g.beginFill(0x2a2a2a);
  g.circle(12, 16, 1);
  g.circle(12, 20, 1);
  g.endFill();

  // arms
  g.beginFill(shirt);
  g.drawRect(3, 14, 3, 10);
  g.drawRect(18, 14, 3, 10);
  g.endFill();
  
  // hands
  g.beginFill(0xd9b38c);
  g.circle(4, 24, 2);
  g.circle(20, 24, 2);
  g.endFill();

  // legs
  g.beginFill(0x2a2a2a);
  g.drawRect(7, 26, 4, 8);
  g.drawRect(13, 26, 4, 8);
  g.endFill();
  
  // shoes
  g.beginFill(0x1a1a1a);
  g.drawRect(6, 33, 5, 3);
  g.drawRect(13, 33, 5, 3);
  g.endFill();

  try {
    const texture = app.renderer.generateTexture(g);
    if (!texture || !texture.source) {
      // Fallback if texture generation fails
      const fallback = new PIXI.Graphics();
      fallback.beginFill(shirt);
      fallback.drawRect(0, 0, 24, 32);
      fallback.endFill();
      const fallbackTexture = app.renderer.generateTexture(fallback);
      if (!fallbackTexture) {
        console.error('Failed to generate fallback persona texture');
        return null as any;
      }
      const sp = new PIXI.Sprite(fallbackTexture);
      if (!sp) return null as any;
      sp.scale.set(2);
      return sp;
    }
    texture.source.scaleMode = 'nearest';
    const sp = new PIXI.Sprite(texture);
    if (!sp) {
      console.error('Failed to create persona sprite');
      return null as any;
    }
    sp.scale.set(2); // "game sprite" sized up
    return sp;
  } catch (e) {
    console.error('Error creating persona:', e);
    return null as any;
  }
}

function speechBubble(text: string): PIXI.Container & { show: () => void; hide: () => void } {
  const c = new PIXI.Container() as any;
  const pad = 6;

  try {
    const t = new PIXI.Text({
      text: text,
      style: {
        fontFamily: 'monospace',
        fontSize: 12,
        fill: 0x2b2b2b,
      }
    });
    
    if (!t) {
      console.error('Failed to create text');
      return c;
    }
    
    const w = t.width + pad * 2;
    const h = t.height + pad * 2;

    const bg = new PIXI.Graphics();
    bg.beginFill(0xf3f0e7);
    bg.lineStyle(2, 0x2b2b2b, 1);
    bg.drawRoundedRect(0, 0, w, h, 6);
    bg.endFill();

    // tail
    bg.beginFill(0xf3f0e7);
    bg.lineStyle(2, 0x2b2b2b, 1);
    bg.moveTo(12, h);
    bg.lineTo(18, h + 8);
    bg.lineTo(24, h);
    bg.endFill();

    if (!bg) {
      console.error('Failed to create bubble background');
      return c;
    }

    t.x = pad;
    t.y = pad;
    safeAddChild(c, bg);
    safeAddChild(c, t);
    c.alpha = 0;

    c.show = () => {
      c.alpha = 1;
      c.visible = true;
    };
    c.hide = () => {
      c.alpha = 0;
      c.visible = false;
    };
  } catch (e) {
    console.error('Error creating speech bubble:', e);
  }

  return c;
}

function addFloorDecorations(app: PIXI.Application, container: PIXI.Container) {
  // Scatter some decorative items on the floor - repositioned for larger canvas
  const decorations = [
    { x: 300, y: 140, type: 'paper' },   // Top area, visible
    { x: 600, y: 220, type: 'clip' },    // Center area
    { x: 900, y: 300, type: 'paper' },   // Right area
    { x: 400, y: 460, type: 'clip' },    // Bottom left
    { x: 750, y: 520, type: 'paper' },   // Bottom right
    { x: 550, y: 350, type: 'clip' },    // Center
    { x: 200, y: 280, type: 'paper' },   // Left center
    { x: 1000, y: 450, type: 'clip' },   // Bottom right area
  ];

  for (const dec of decorations) {
    try {
      const item = new PIXI.Graphics();
      
      if (dec.type === 'paper') {
        // Small paper/document - make bigger
        item.beginFill(0xf5f5dc);
        item.drawRect(0, 0, 12, 16);
        item.endFill();
        item.lineStyle(2, 0xd0d0c0, 1);
        item.drawRect(0, 0, 12, 16);
        // Fold line
        item.lineStyle(1, 0xc0c0b0, 0.8);
        item.moveTo(6, 0);
        item.lineTo(6, 16);
        // Text lines
        item.lineStyle(1, 0xc0c0b0, 0.5);
        item.moveTo(2, 4);
        item.lineTo(10, 4);
        item.moveTo(2, 8);
        item.lineTo(10, 8);
      } else if (dec.type === 'clip') {
        // Paper clip - make bigger
        item.beginFill(0x808080);
        item.drawRect(0, 0, 10, 4);
        item.endFill();
        item.lineStyle(1, 0x606060, 1);
        item.drawRect(0, 0, 10, 4);
        // Clip detail
        item.beginFill(0x606060);
        item.drawRect(2, 1, 6, 2);
        item.endFill();
      }
      
      if (item) {
        item.x = dec.x;
        item.y = dec.y;
        container.addChild(item);
      }
    } catch (e) {
      console.error('Error creating floor decoration:', e);
    }
  }
}

function addPlants(app: PIXI.Application, container: PIXI.Container) {
  // Plant positions - adjusted for larger canvas
  const plantPositions = [
    { x: 80, y: 120 },     // Top left corner
    { x: 1080, y: 140 },   // Top right corner
    { x: 60, y: 570 },     // Bottom left corner
    { x: 1100, y: 550 },   // Bottom right corner
    { x: 580, y: 90 },     // Top center left
    { x: 720, y: 90 },     // Top center right
  ];

  for (const pos of plantPositions) {
    const plant = makePlant(app);
    if (plant) {
      plant.x = pos.x;
      plant.y = pos.y;
      container.addChild(plant);
    }
  }
}

function makePlant(app: PIXI.Application): PIXI.Container {
  const container = new PIXI.Container();
  
  try {
    // Pot - make bigger
    const pot = new PIXI.Graphics();
    pot.beginFill(0x6a5246);
    pot.drawRect(0, 0, 20, 16);
    pot.endFill();
    pot.lineStyle(2, 0x4a3a34, 1);
    pot.drawRect(0, 0, 20, 16);
    // Pot rim
    pot.beginFill(0x5a4236);
    pot.drawRect(0, 0, 20, 4);
    pot.endFill();
    // Pot shadow
    pot.beginFill(0x4a3a34);
    pot.drawRect(2, 14, 16, 2);
    pot.endFill();
    
    // Plant leaves - make bigger and more visible
    const leaves = new PIXI.Graphics();
    // Leaf 1 (left)
    leaves.beginFill(0x4a7c59);
    leaves.drawEllipse(5, -10, 8, 10);
    leaves.endFill();
    leaves.lineStyle(2, 0x3a6c49, 1);
    leaves.drawEllipse(5, -10, 8, 10);
    
    // Leaf 2 (center) - tallest
    leaves.beginFill(0x5a8c69);
    leaves.drawEllipse(10, -14, 9, 12);
    leaves.endFill();
    leaves.lineStyle(2, 0x4a7c59, 1);
    leaves.drawEllipse(10, -14, 9, 12);
    
    // Leaf 3 (right)
    leaves.beginFill(0x4a7c59);
    leaves.drawEllipse(15, -10, 8, 10);
    leaves.endFill();
    leaves.lineStyle(2, 0x3a6c49, 1);
    leaves.drawEllipse(15, -10, 8, 10);
    
    // Small leaf 4 (back)
    leaves.beginFill(0x3a6c49);
    leaves.drawEllipse(10, -8, 6, 8);
    leaves.endFill();
    
    if (pot) {
      safeAddChild(container, pot);
    }
    if (leaves) {
      safeAddChild(container, leaves);
    }
  } catch (e) {
    console.error('Error creating plant:', e);
  }
  
  return container;
}

function addBackgroundElements(app: PIXI.Application, container: PIXI.Container) {
  // Window frames on the wall - adjusted for larger canvas
  const window1 = new PIXI.Graphics();
  window1.beginFill(0x1a1a1a);
  window1.drawRect(250, 35, 80, 50);
  window1.endFill();
  window1.lineStyle(3, 0x2a1f1b, 1);
  window1.drawRect(250, 35, 80, 50);
  // Window panes
  window1.lineStyle(2, 0x0a0a0a, 1);
  window1.moveTo(290, 35);
  window1.lineTo(290, 85);
  window1.moveTo(250, 60);
  window1.lineTo(330, 60);
  container.addChild(window1);

  const window2 = new PIXI.Graphics();
  window2.beginFill(0x1a1a1a);
  window2.drawRect(870, 35, 80, 50);
  window2.endFill();
  window2.lineStyle(3, 0x2a1f1b, 1);
  window2.drawRect(870, 35, 80, 50);
  // Window panes
  window2.lineStyle(2, 0x0a0a0a, 1);
  window2.moveTo(910, 35);
  window2.lineTo(910, 85);
  window2.moveTo(870, 60);
  window2.lineTo(950, 60);
  container.addChild(window2);

  // Wall clock - centered and bigger
  const clock = new PIXI.Graphics();
  clock.beginFill(0x4a3a34);
  clock.circle(600, 45, 20);
  clock.endFill();
  clock.lineStyle(4, 0x2a1f1b, 1);
  clock.circle(600, 45, 20);
  // Clock face
  clock.beginFill(0xf5f5dc);
  clock.circle(600, 45, 17);
  clock.endFill();
  // Clock hands - make thicker
  clock.lineStyle(3, 0x2a1f1b, 1);
  clock.moveTo(600, 45);
  clock.lineTo(600, 35); // Hour hand
  clock.moveTo(600, 45);
  clock.lineTo(612, 45); // Minute hand
  // Clock center dot
  clock.beginFill(0x2a1f1b);
  clock.circle(600, 45, 3);
  clock.endFill();
  container.addChild(clock);
}
