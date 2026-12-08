const { dest, parallel, series, src, watch } = require('gulp');
const pump = require('pump');

const livereload = require('gulp-livereload');
const postcss = require('gulp-postcss');
const concat = require('gulp-concat');
const zip = require('gulp-zip');
const uglify = require('gulp-uglify');
const beeper = require('beeper');

const autoprefixer = require('autoprefixer');
const colorFunction = require('postcss-color-function');
const cssnano = require('cssnano');
const customProperties = require('postcss-custom-properties');
const easyimport = require('postcss-easy-import');

const templateSources = ['*.hbs', 'partials/**/*.hbs', '!node_modules/**/*.hbs'];
const scriptSources = [
    'assets/js/swup.js',
    'assets/js/SwupScriptsPlugin.js',
    'assets/js/SwupScrollPlugin.js',
    'assets/js/script.js'
];

function serve(done) {
    livereload.listen();
    done();
}

const handleError = (done) => {
    return function (err) {
        if (err) {
            beeper();
        }
        return done(err);
    };
};

function hbs(done) {
    pump([
        src(templateSources),
        livereload()
    ], handleError(done));
}

function css(done) {
    const processors = [
        easyimport,
        customProperties({preserve: false}),
        colorFunction(),
        autoprefixer(),
        cssnano()
    ];

    pump([
        src('assets/css/*.css', {sourcemaps: true}),
        postcss(processors),
        dest('assets/built/', {sourcemaps: '.'}),
        livereload()
    ], handleError(done));
}

function js(done) {
    pump([
        src(scriptSources, {sourcemaps: true}),
        uglify(),
        concat('script.js'),
        dest('assets/built/', {sourcemaps: '.'}),
        livereload()
    ], handleError(done));
}

function copyFonts(done) {
    pump([
        src('assets/fonts/**/*'),
        dest('assets/built/fonts')
    ], handleError(done));
}

function zipper(done) {
    const targetDir = 'dist/';
    const themeName = require('./package.json').name;
    const filename = themeName + '.zip';

    pump([
        src([
            '**',
            '!node_modules', '!node_modules/**',
            '!dist', '!dist/**'
        ]),
        zip(filename),
        dest(targetDir)
    ], handleError(done));
}

const cssWatcher = () => watch('assets/css/**', css);
const jsWatcher = () => watch('assets/js/**', js);
const hbsWatcher = () => watch(templateSources, hbs);
const watcher = parallel(cssWatcher, hbsWatcher, jsWatcher);
const build = series(css, js, copyFonts);
const dev = series(build, serve, watcher);

exports.build = build;
exports.zip = series(build, zipper);
exports.default = dev;
