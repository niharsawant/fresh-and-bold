(function () {
    if (window.freshAndBoldSwupInitialized) {
        return;
    }
    window.freshAndBoldSwupInitialized = true;

    // Please note, Swup removes all the navigaton level events like popState, etc. 
    
    var swup = new Swup({
        containers: [
            "#swup-body",
            "#swup-navigation-primary"
        ],
        plugins: [new SwupScrollPlugin({ doScrollingRightAway: true }), new SwupScriptsPlugin({ optin: true })]
    });

    var scrollWithAnchorOffset = swup.scrollTo;
    swup.scrollTo = function (offset) {
        var adjustedOffset = typeof offset === 'number' ? Math.max(0, offset - 16) : offset;
        return scrollWithAnchorOffset.call(swup, adjustedOffset);
    };

    var scrollToHashTarget = function (hash) {
        if (!hash || hash === '#') {
            return;
        }

        var targetId;
        try {
            targetId = decodeURIComponent(hash.slice(1));
        } catch (error) {
            targetId = hash.slice(1);
        }

        var target = document.getElementById(targetId) || document.getElementsByName(targetId)[0];
        if (!target) {
            return;
        }

        var top = target.getBoundingClientRect().top + window.pageYOffset;
        if (swup.scrollTo) {
            swup.scrollTo(top);
        } else {
            window.scrollTo({ top: Math.max(0, top - 16), behavior: 'smooth' });
        }
    };

    var initialHash = window.location.hash;
    if (initialHash) {
        // Replace the browser's immediate fragment jump with a smooth scroll after load.
        window.scrollTo(0, 0);
        var scrollToInitialHash = function () {
            scrollToHashTarget(initialHash);
        };

        if (document.readyState === 'complete') {
            window.setTimeout(scrollToInitialHash, 0);
        } else {
            window.addEventListener('load', scrollToInitialHash, { once: true });
        }
    }

    // Swup replaces selected body containers, but Ghost can output page-specific
    // styles in {{ghost_head}} and page classes on <body>. Preserve both in its
    // page cache and synchronize them before each client-side render.
    var managedHeadStyleSelector = 'style, link[rel~="stylesheet"]';
    var managedHeadStyleAttribute = 'data-swup-managed-head-style';
    var isThemeStylesheet = function (element) {
        return element.tagName.toLowerCase() === 'link' &&
            /\/assets\/built\/screen\.css(?:[?#]|$)/.test(element.getAttribute('href') || '');
    };

    var getHeadStyles = function (doc, baseUrl) {
        return Array.prototype.map.call(doc.head.querySelectorAll(managedHeadStyleSelector), function (element) {
            if (isThemeStylesheet(element)) {
                return null;
            }

            var copy = element.cloneNode(true);
            if (copy.tagName.toLowerCase() === 'link') {
                var href = copy.getAttribute('href');
                if (href) {
                    copy.setAttribute('href', new URL(href, baseUrl).href);
                }
            }

            return copy.outerHTML;
        }).filter(Boolean);
    };

    var insertHeadStyle = function (html) {
        var parsedStyle = new DOMParser().parseFromString(html, 'text/html').head.firstElementChild;
        if (!parsedStyle) {
            return;
        }

        parsedStyle.setAttribute(managedHeadStyleAttribute, 'true');
        var themeStylesheet = document.head.querySelector('link[href*="/assets/built/screen.css"]');
        if (themeStylesheet) {
            document.head.insertBefore(parsedStyle, themeStylesheet);
        } else {
            document.head.appendChild(parsedStyle);
        }
    };

    var currentHeadStyles = getHeadStyles(document, window.location.href);
    document.head.querySelectorAll(managedHeadStyleSelector).forEach(function (element) {
        if (!isThemeStylesheet(element)) {
            element.setAttribute(managedHeadStyleAttribute, 'true');
        }
    });

    var initialPage = swup.cache.getCurrentPage();
    if (initialPage) {
        initialPage.headStyles = currentHeadStyles;
        initialPage.bodyClass = document.body.className;
    }

    var originalGetPageData = swup.getPageData;
    swup.getPageData = function (response) {
        var page = originalGetPageData.call(this, response);
        if (!page) {
            return page;
        }

        var parsedPage = new DOMParser().parseFromString(response.responseText, 'text/html');
        page.headStyles = getHeadStyles(parsedPage, response.responseURL || window.location.href);
        page.bodyClass = parsedPage.body ? parsedPage.body.className : '';
        return page;
    };

    var originalRenderPage = swup.renderPage;
    swup.renderPage = function (page, popstate) {
        if (page.headStyles && JSON.stringify(page.headStyles) !== JSON.stringify(currentHeadStyles)) {
            document.head.querySelectorAll('[' + managedHeadStyleAttribute + '="true"]').forEach(function (element) {
                element.remove();
            });
            page.headStyles.forEach(insertHeadStyle);
            currentHeadStyles = page.headStyles;
        }

        if (typeof page.bodyClass === 'string') {
            document.body.className = page.bodyClass;
        }

        originalRenderPage.call(this, page, popstate);
    };

    // Adds active state to the logo
    var updateLogoState = function () {
        var url = new URL(window.location.href);
        var sitelogo = document.getElementsByClassName('site-head-logo')[0];

        if (url.pathname == '/') {
            sitelogo.classList.add('nav-current');
        } else {
            sitelogo.classList.remove('nav-current');
        }
    };

    var updateThemeToggle = function () {
        var isDark = document.body.classList.contains('theme-dark');
        document.querySelectorAll('[data-theme-toggle]').forEach(function (toggle) {
            toggle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
            var label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
            toggle.setAttribute('aria-label', label);
            toggle.setAttribute('title', label);
        });
    };

    var applySavedTheme = function () {
        var savedTheme = null;
        try {
            savedTheme = window.localStorage.getItem('fresh-and-bold-theme');
        } catch (error) {
            savedTheme = null;
        }
        var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        var isDark = savedTheme === 'dark' || (savedTheme !== 'light' && prefersDark);
        document.body.classList.toggle('theme-dark', isDark);
        updateThemeToggle();
    };

    var addBookmarkReadActions = function () {
        document.querySelectorAll('.post-content-body .kg-bookmark-card').forEach(function (card) {
            var content = card.querySelector('.kg-bookmark-content');
            if (!content || content.querySelector('.kg-bookmark-read')) {
                return;
            }

            var action = document.createElement('span');
            action.className = 'kg-bookmark-read';
            action.appendChild(document.createTextNode('Read more '));

            var arrow = document.createElement('span');
            arrow.className = 'kg-bookmark-read-arrow';
            arrow.setAttribute('aria-hidden', 'true');
            arrow.textContent = '→';
            action.appendChild(arrow);
            content.appendChild(action);
        });
    };

    var updateGalleryImageRatios = function () {
        document.querySelectorAll('.kg-gallery-image img').forEach(function (image) {
            var container = image.closest('.kg-gallery-image');
            var width = Number(image.getAttribute('width'));
            var height = Number(image.getAttribute('height'));

            if (!container || !width || !height) {
                return;
            }

            container.style.flex = width / height + ' 1 0%';
        });
    };

    var imageLightbox = null;
    var activeLightboxImage = null;
    var imageLightboxOpen = false;
    var imageLightboxImages = [];
    var imageLightboxIndex = 0;
    var imageLightboxSwipeStart = null;
    var imageLightboxIdleTimer = null;
    var imageLightboxAnimation = null;

    var revealImageLightboxControls = function () {
        if (!imageLightbox || !imageLightboxOpen) {
            return;
        }

        imageLightbox.classList.remove('is-idle');
        window.clearTimeout(imageLightboxIdleTimer);
        imageLightboxIdleTimer = window.setTimeout(function () {
            if (imageLightboxOpen) {
                imageLightbox.classList.add('is-idle');
            }
        }, 5000);
    };

    var getLargestImageSource = function (image) {
        var srcset = image.getAttribute('srcset');
        if (!srcset) {
            return image.currentSrc || image.src;
        }

        var bestCandidate = null;
        srcset.split(',').forEach(function (candidate) {
            var parts = candidate.trim().split(/\s+/);
            var descriptor = parts[1] || '';
            var width = descriptor.match(/^(\d+(?:\.\d+)?)w$/);
            var density = descriptor.match(/^(\d+(?:\.\d+)?)x$/);
            var parsedCandidate = {
                src: parts[0],
                score: width ? Number(width[1]) : (density ? Number(density[1]) * 100000 : 0)
            };

            if (parsedCandidate.src && parsedCandidate.score > 0 &&
                (!bestCandidate || parsedCandidate.score > bestCandidate.score)) {
                bestCandidate = parsedCandidate;
            }
        });

        return bestCandidate
            ? new URL(bestCandidate.src, window.location.href).href
            : (image.currentSrc || image.src);
    };

    var finishClosingImageLightbox = function () {
        if (!imageLightbox || imageLightboxOpen || imageLightbox.hidden) {
            return;
        }

        imageLightbox.hidden = true;
        if (activeLightboxImage && activeLightboxImage.isConnected) {
            activeLightboxImage.focus();
        }
        activeLightboxImage = null;
        imageLightboxImages = [];
        imageLightboxIndex = 0;
    };

    var showImageLightboxImage = function (index, direction) {
        if (!imageLightboxImages.length) {
            return;
        }

        var preview = imageLightbox.querySelector('.image-lightbox__image');
        imageLightboxIndex = (index + imageLightboxImages.length) % imageLightboxImages.length;
        var image = imageLightboxImages[imageLightboxIndex];
        var source = getLargestImageSource(image);
        var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (imageLightboxAnimation) {
            imageLightboxAnimation.cancel();
            imageLightboxAnimation = null;
        }

        preview.alt = image.alt || '';
        imageLightbox.querySelector('.image-lightbox__status').textContent =
            'Image ' + (imageLightboxIndex + 1) + ' of ' + imageLightboxImages.length;

        if (!direction || reducedMotion || typeof preview.animate !== 'function') {
            preview.src = source;
            return;
        }

        var outgoingX = direction > 0 ? '-100%' : '100%';
        var incomingX = direction > 0 ? '100%' : '-100%';
        imageLightboxAnimation = preview.animate([
            { transform: 'translateX(0)', opacity: 1 },
            { transform: 'translateX(' + outgoingX + ')', opacity: 0.7 }
        ], { duration: 180, easing: 'ease-in', fill: 'forwards' });
        imageLightboxAnimation.onfinish = function () {
            preview.src = source;
            imageLightboxAnimation = preview.animate([
                { transform: 'translateX(' + incomingX + ')', opacity: 0.7 },
                { transform: 'translateX(0)', opacity: 1 }
            ], { duration: 240, easing: 'ease-out', fill: 'forwards' });
            imageLightboxAnimation.onfinish = function () {
                imageLightboxAnimation.cancel();
                imageLightboxAnimation = null;
            };
        };
    };

    var moveImageLightbox = function (direction) {
        if (imageLightboxImages.length > 1) {
            showImageLightboxImage(imageLightboxIndex + direction, direction);
        }
    };

    var closeImageLightbox = function () {
        if (!imageLightbox || !imageLightboxOpen) {
            return;
        }

        imageLightboxOpen = false;
        window.clearTimeout(imageLightboxIdleTimer);
        imageLightbox.classList.remove('is-idle');
        imageLightbox.classList.remove('is-visible');
        document.body.classList.remove('image-lightbox-open');

        var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion) {
            finishClosingImageLightbox();
        } else {
            window.setTimeout(finishClosingImageLightbox, 300);
        }
    };

    var openImageLightbox = function (image) {
        if (!imageLightbox) {
            return;
        }

        activeLightboxImage = image;
        imageLightboxImages = Array.prototype.slice.call(
            document.querySelectorAll('#swup-body img.kg-image.image-lightbox-trigger')
        );
        imageLightboxIndex = Math.max(0, imageLightboxImages.indexOf(image));
        showImageLightboxImage(imageLightboxIndex);

        var hasSlider = imageLightboxImages.length > 1;
        imageLightbox.querySelector('.image-lightbox__previous').hidden = !hasSlider;
        imageLightbox.querySelector('.image-lightbox__next').hidden = !hasSlider;
        imageLightbox.hidden = false;
        imageLightboxOpen = true;
        revealImageLightboxControls();
        document.body.classList.add('image-lightbox-open');
        window.requestAnimationFrame(function () {
            if (imageLightboxOpen) {
                imageLightbox.classList.add('is-visible');
            }
        });
        imageLightbox.querySelector('.image-lightbox__close').focus();
    };

    var prepareLightboxImages = function () {
        document.querySelectorAll('#swup-body img.image-lightbox-trigger:not(.kg-image)').forEach(function (image) {
            image.classList.remove('image-lightbox-trigger');
            image.removeAttribute('tabindex');
            image.removeAttribute('aria-haspopup');
        });

        document.querySelectorAll('#swup-body img.kg-image').forEach(function (image) {
            if (image.closest('button, [role="button"], [data-no-lightbox]')) {
                image.classList.remove('image-lightbox-trigger');
                image.removeAttribute('tabindex');
                image.removeAttribute('aria-haspopup');
                return;
            }

            image.classList.add('image-lightbox-trigger');
            image.setAttribute('tabindex', '0');
            image.setAttribute('aria-haspopup', 'dialog');
        });
    };

    var initImageLightbox = function () {
        if (!imageLightbox) {
            imageLightbox = document.createElement('div');
            imageLightbox.className = 'image-lightbox';
            imageLightbox.hidden = true;
            imageLightbox.setAttribute('role', 'dialog');
            imageLightbox.setAttribute('aria-modal', 'true');
            imageLightbox.setAttribute('aria-label', 'Image preview');
            imageLightbox.innerHTML = '<button class="image-lightbox__nav image-lightbox__previous" type="button" aria-label="Previous image" title="Previous image" hidden><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m15 18-6-6 6-6" /></svg></button><button class="image-lightbox__nav image-lightbox__next" type="button" aria-label="Next image" title="Next image" hidden><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 18 6-6-6-6" /></svg></button><button class="image-lightbox__close" type="button" aria-label="Close image preview" title="Close image preview"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 5l14 14M19 5L5 19" /></svg></button><img class="image-lightbox__image" alt=""><span class="image-lightbox__status" aria-live="polite" aria-atomic="true"></span>';
            document.body.appendChild(imageLightbox);
            imageLightbox.addEventListener('transitionend', function (event) {
                if (event.target === imageLightbox && event.propertyName === 'opacity') {
                    finishClosingImageLightbox();
                }
            });

            imageLightbox.addEventListener('click', function (event) {
                revealImageLightboxControls();
                if (event.target.closest('.image-lightbox__previous')) {
                    moveImageLightbox(-1);
                } else if (event.target.closest('.image-lightbox__next')) {
                    moveImageLightbox(1);
                } else if (event.target === imageLightbox || event.target.closest('.image-lightbox__close')) {
                    closeImageLightbox();
                }
            });

            imageLightbox.addEventListener('pointerdown', function (event) {
                revealImageLightboxControls();
                if (event.target !== imageLightbox.querySelector('.image-lightbox__image') || imageLightboxImages.length < 2) {
                    return;
                }

                imageLightboxSwipeStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
                if (event.target.setPointerCapture) {
                    event.target.setPointerCapture(event.pointerId);
                }
            });

            imageLightbox.addEventListener('pointerup', function (event) {
                if (!imageLightboxSwipeStart || imageLightboxSwipeStart.pointerId !== event.pointerId) {
                    return;
                }

                var deltaX = event.clientX - imageLightboxSwipeStart.x;
                var deltaY = event.clientY - imageLightboxSwipeStart.y;
                imageLightboxSwipeStart = null;

                if (Math.abs(deltaX) >= 48 && Math.abs(deltaX) > Math.abs(deltaY)) {
                    moveImageLightbox(deltaX < 0 ? 1 : -1);
                }
            });

            imageLightbox.addEventListener('pointercancel', function () {
                imageLightboxSwipeStart = null;
            });

            imageLightbox.addEventListener('pointermove', revealImageLightboxControls);
        }

        prepareLightboxImages();
    };

    document.addEventListener('click', function (event) {
        var image = event.target.closest && event.target.closest('#swup-body img.kg-image.image-lightbox-trigger');
        if (!image) {
            return;
        }

        event.preventDefault();
        openImageLightbox(image);
    });

    document.addEventListener('keydown', function (event) {
        if (imageLightboxOpen) {
            revealImageLightboxControls();
        }

        if (imageLightboxOpen && event.key === 'Escape') {
            closeImageLightbox();
            return;
        }

        if (imageLightboxOpen && imageLightboxImages.length > 1 && event.key === 'ArrowLeft') {
            event.preventDefault();
            moveImageLightbox(-1);
            return;
        }

        if (imageLightboxOpen && imageLightboxImages.length > 1 && event.key === 'ArrowRight') {
            event.preventDefault();
            moveImageLightbox(1);
            return;
        }

        var image = event.target.closest && event.target.closest('#swup-body img.kg-image.image-lightbox-trigger');
        if (image && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            openImageLightbox(image);
        }

        if (imageLightboxOpen && event.key === 'Tab') {
            var controls = Array.prototype.slice.call(imageLightbox.querySelectorAll('button:not([hidden])'));
            var firstControl = controls[0];
            var lastControl = controls[controls.length - 1];

            if (event.shiftKey && document.activeElement === firstControl) {
                event.preventDefault();
                lastControl.focus();
            } else if (!event.shiftKey && document.activeElement === lastControl) {
                event.preventDefault();
                firstControl.focus();
            }
        }
    });

    var postGridObserver = null;
    var initPostGridInfiniteScroll = function () {
        if (postGridObserver) {
            postGridObserver.disconnect();
            postGridObserver = null;
        }

        var grid = document.querySelector('[data-infinite-post-grid]');
        var loader = document.querySelector('[data-post-grid-loader]');
        if (!grid || !loader) {
            return;
        }

        var pageSize = parseInt(grid.getAttribute('data-page-size'), 10) || 15;
        var initialCount = grid.children.length;
        var apiKey = grid.getAttribute('data-content-api-key');
        var siteUrl = (grid.getAttribute('data-site-url') || '').replace(/\/+$/, '');
        var cardType = grid.getAttribute('data-card-type') || 'image';

        // Only start infinite loading when the initial server-rendered page is full.
        if (initialCount !== pageSize || !apiKey || !siteUrl || !window.fetch) {
            loader.hidden = true;
            return;
        }

        loader.hidden = false;
        var page = 2;
        var isLoading = false;
        var isFinished = false;
        var observer = null;
        var retryButton = null;

        var stopLoading = function () {
            isFinished = true;
            loader.hidden = true;
            if (observer) {
                observer.disconnect();
            }
            if (postGridObserver === observer) {
                postGridObserver = null;
            }
        };

        var makeImagePostCard = function (post) {
            var container = document.createElement('div');
            container.className = 'post-card-article-container';
            container.title = post.title || '';

            var article = document.createElement('article');
            article.className = 'post-card-article ' + (post.featured ? 'featured ' : '') + (post.feature_image ? 'with-image' : 'no-image');
            if (post.feature_image) {
                article.style.backgroundImage = 'url("' + String(post.feature_image).replace(/["\\\n\r]/g, '\\$&') + '")';
            }

            var link = document.createElement('a');
            link.className = 'post-card-article-link';
            link.href = post.url;

            var content = document.createElement('div');
            content.className = 'post-card-content';

            var title = document.createElement('h2');
            title.className = 'post-card-article-title';
            title.textContent = post.title || '';

            content.appendChild(title);
            link.appendChild(content);
            article.appendChild(link);
            container.appendChild(article);
            return container;
        };

        var makeListPostCard = function (post) {
            var container = document.createElement('div');
            container.className = 'post-list-article-container';

            var heading = document.createElement('h2');
            var link = document.createElement('a');
            link.href = post.url;
            link.textContent = post.title || '';
            heading.appendChild(link);
            container.appendChild(heading);

            var excerpt = document.createElement('p');
            excerpt.className = 'post-list-article-description';
            excerpt.textContent = post.excerpt || '';
            container.appendChild(excerpt);

            var footer = document.createElement('div');
            footer.className = 'post-list-article-footer';
            if (post.published_at) {
                footer.appendChild(document.createTextNode(new Date(post.published_at).toLocaleDateString('en-US', {
                    month: 'long', day: '2-digit', year: 'numeric', timeZone: 'UTC'
                })));
            }

            var visibleTags = (post.tags || []).filter(function (tag) {
                return tag.visibility !== 'internal';
            });
            if (visibleTags.length) {
                footer.appendChild(document.createTextNode(' in '));
                visibleTags.forEach(function (tag, index) {
                    if (index) {
                        footer.appendChild(document.createTextNode(', '));
                    }
                    var tagLink = document.createElement('a');
                    tagLink.href = tag.url;
                    tagLink.textContent = tag.name;
                    footer.appendChild(tagLink);
                });
            }

            container.appendChild(footer);
            return container;
        };

        var loadNextPage = function () {
            if (isLoading || isFinished) {
                return;
            }

            loader.classList.remove('retry');
            if (retryButton && retryButton.parentNode) {
                retryButton.parentNode.removeChild(retryButton);
                retryButton = null;
            }

            isLoading = true;
            loader.classList.add('loading');

            var endpoint = new URL(siteUrl + '/ghost/api/content/posts/');
            endpoint.searchParams.set('key', apiKey);
            endpoint.searchParams.set('filter', grid.getAttribute('data-filter'));
            endpoint.searchParams.set('order', 'featured desc,published_at desc');
            endpoint.searchParams.set('limit', String(pageSize));
            endpoint.searchParams.set('page', String(page));
            endpoint.searchParams.set('fields', cardType === 'list'
                ? 'id,title,url,excerpt,published_at'
                : 'id,title,url,feature_image,featured');
            if (cardType === 'list') {
                endpoint.searchParams.set('include', 'tags');
            }

            window.fetch(endpoint.href, { headers: { 'Accept-Version': 'v5.0' } })
                .then(function (response) {
                    // Ghost may return 404 when requesting a page beyond the final result page.
                    if (response.status === 404) {
                        return { posts: [] };
                    }
                    if (!response.ok) {
                        throw new Error('Ghost Content API returned ' + response.status);
                    }
                    return response.json();
                })
                .then(function (data) {
                    var posts = data.posts || [];
                    if (posts.length === 0) {
                        stopLoading();
                        return;
                    }

                    var fragment = document.createDocumentFragment();
                    posts.forEach(function (post) {
                        fragment.appendChild(cardType === 'list' ? makeListPostCard(post) : makeImagePostCard(post));
                    });
                    grid.appendChild(fragment);
                    page += 1;

                    if (posts.length < pageSize) {
                        stopLoading();
                    }
                })
                .catch(function (error) {
                    console.error('Unable to load more posts:', error);
                    loader.classList.add('retry');
                    retryButton = document.createElement('button');
                    retryButton.className = 'button secondary';
                    retryButton.type = 'button';
                    retryButton.setAttribute('data-post-grid-retry', '');
                    retryButton.textContent = 'Retry';
                    retryButton.addEventListener('click', loadNextPage);
                    loader.appendChild(retryButton);
                })
                .then(function () {
                    isLoading = false;
                    loader.classList.remove('loading');
                });
        };

        if ('IntersectionObserver' in window) {
            observer = new IntersectionObserver(function (entries) {
                if (!loader.classList.contains('retry') && entries.some(function (entry) { return entry.isIntersecting; })) {
                    loadNextPage();
                }
            }, { rootMargin: '300px 0px' });
            postGridObserver = observer;
            observer.observe(loader);
        }
    };

    var systemTheme = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    if (systemTheme) {
        systemTheme.addEventListener('change', function () {
            var savedTheme = null;
            try {
                savedTheme = window.localStorage.getItem('fresh-and-bold-theme');
            } catch (error) {
                savedTheme = null;
            }
            if (savedTheme !== 'dark' && savedTheme !== 'light') {
                applySavedTheme();
            }
        });
    }

    document.addEventListener('click', function (event) {
        var toggle = event.target.closest('[data-theme-toggle]');
        if (!toggle) {
            return;
        }

        var isDark = !document.body.classList.contains('theme-dark');
        document.body.classList.toggle('theme-dark', isDark);
        try {
            window.localStorage.setItem('fresh-and-bold-theme', isDark ? 'dark' : 'light');
        } catch (error) {
            // The toggle still works for this page view if storage is unavailable.
        }
        updateThemeToggle();
    });

    document.addEventListener('DOMContentLoaded', function () {
        // Mobile Menu Trigger
        var navBurger = document.getElementsByClassName('nav-burger')[0];
        var body = document.getElementsByTagName('body')[0];

        navBurger.addEventListener('click', function () {
            if (body.classList.contains('site-head-open')) {
                body.classList.remove('site-head-open');
            } else {
                body.classList.add('site-head-open');
            }
        });

        updateLogoState();
        applySavedTheme();
        addBookmarkReadActions();
        updateGalleryImageRatios();
        initImageLightbox();
        initPostGridInfiniteScroll();
    });

    swup.on('contentReplaced', function (event) {
        var body = document.getElementsByTagName('body')[0];
        body.classList.remove('site-head-open');
        updateLogoState();
        applySavedTheme();
        addBookmarkReadActions();
        updateGalleryImageRatios();
        initImageLightbox();
        initPostGridInfiniteScroll();
    });
})();
