import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  @ViewChild('videoPlayer', { static: true })
  videoPlayer!: ElementRef<HTMLVideoElement>;

  videoUrl =
    'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

  isPlaying = false;
  currentTime = 0;
  duration = 0;
  playbackSpeed = 1;
  availableSpeeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  volume = 1;
  showSpeedMenu = false;

  thumbnails: { time: number; url: string }[] = [];
  isGeneratingThumbnails = false;

  private animationFrameId: number | null = null;

  ngOnInit() {
    this.setupVideoListeners();
    this.startTimeUpdate();
  }

  ngOnDestroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  setupVideoListeners() {
    const video = this.videoPlayer.nativeElement;

    video.addEventListener('loadedmetadata', () => {
      this.duration = video.duration;
      setTimeout(() => this.generateThumbnails(), 500);
    });

    video.addEventListener('play', () => {
      this.isPlaying = true;
    });

    video.addEventListener('pause', () => {
      this.isPlaying = false;
    });

    video.addEventListener('ended', () => {
      this.isPlaying = false;
    });
  }

  startTimeUpdate() {
    const updateTime = () => {
      if (this.videoPlayer && this.videoPlayer.nativeElement) {
        this.currentTime = this.videoPlayer.nativeElement.currentTime;
      }
      this.animationFrameId = requestAnimationFrame(updateTime);
    };
    updateTime();
  }

  togglePlayPause() {
    const video = this.videoPlayer.nativeElement;
    if (this.isPlaying) {
      video.pause();
    } else {
      video.play();
    }
  }

  skipBackward(seconds: number = 10) {
    const video = this.videoPlayer.nativeElement;
    video.currentTime = Math.max(0, video.currentTime - seconds);
  }

  skipForward(seconds: number = 10) {
    const video = this.videoPlayer.nativeElement;
    video.currentTime = Math.min(video.duration, video.currentTime + seconds);
  }

  onSeek(event: Event) {
    const input = event.target as HTMLInputElement;
    const video = this.videoPlayer.nativeElement;
    video.currentTime = parseFloat(input.value);
  }

  setPlaybackSpeed(speed: number) {
    this.playbackSpeed = speed;
    this.videoPlayer.nativeElement.playbackRate = speed;
    this.showSpeedMenu = false;
  }

  toggleSpeedMenu() {
    this.showSpeedMenu = !this.showSpeedMenu;
  }

  formatTime(seconds: number): string {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins
        .toString()
        .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  }

  generateThumbnails() {
    if (this.isGeneratingThumbnails) return;

    this.isGeneratingThumbnails = true;
    const video = this.videoPlayer.nativeElement;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      this.isGeneratingThumbnails = false;
      return;
    }

    const thumbnailCount = Math.min(30, Math.ceil(this.duration / 5));
    const interval = this.duration / thumbnailCount;

    canvas.width = 120;
    canvas.height = 68;

    const originalTime = video.currentTime;
    let currentIndex = 0;

    const captureFrame = () => {
      if (currentIndex >= thumbnailCount) {
        video.currentTime = originalTime;
        this.isGeneratingThumbnails = false;
        this.thumbnails.sort((a, b) => a.time - b.time);
        return;
      }

      const time = currentIndex * interval;
      video.currentTime = time;

      const seekedHandler = () => {
        video.removeEventListener('seeked', seekedHandler);

        try {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          this.thumbnails.push({
            time: time,
            url: canvas.toDataURL('image/jpeg', 0.6),
          });
        } catch (e) {
          console.error('Error generating thumbnail:', e);
        }

        currentIndex++;
        setTimeout(captureFrame, 50);
      };

      video.addEventListener('seeked', seekedHandler, { once: true });
    };

    captureFrame();
  }

  jumpToTime(time: number) {
    if (this.isGeneratingThumbnails) return;

    const video = this.videoPlayer.nativeElement;
    video.currentTime = time;
    if (this.isPlaying) {
      video.play();
    }
  }
}
