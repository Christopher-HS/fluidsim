export default class Vector2D {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    copy() {
        return new Vector2D(this.x, this.y);
    }

    add(v) {
        this.x += v.x;
        this.y += v.y;
        return this;
    }

    sub(v) {
        this.x -= v.x;
        this.y -= v.y;
        return this;
    }

    mult(n) {
        this.x *= n;
        this.y *= n;
        return this;
    }

    div(n) {
        if (n !== 0) {
            this.x /= n;
            this.y /= n;
        }
        return this;
    }

    mag() {
        return Math.hypot(this.x, this.y);
    }

    normalize() {
        const m = this.mag();
        if (m !== 0) this.div(m);
        return this;
    }

    setMag(n) {
        return this.normalize().mult(n);
    }

    limit(max) {
        if (this.mag() > max) this.setMag(max);
        return this;
    }

    dist(v) {
        return Math.hypot(this.x - v.x, this.y - v.y);
    }

    heading() {
        return Math.atan2(this.y, this.x);
    }

    static add(v1, v2) {
        return new Vector2D(v1.x + v2.x, v1.y + v2.y);
    }

    static sub(v1, v2) {
        return new Vector2D(v1.x - v2.x, v1.y - v2.y);
    }

    static mult(v, n) {
        return new Vector2D(v.x * n, v.y * n);
    }

    static div(v, n) {
        return n !== 0 ? new Vector2D(v.x / n, v.y / n) : new Vector2D();
    }

    static dist(v1, v2) {
        return Math.hypot(v1.x - v2.x, v1.y - v2.y);
    }
}
