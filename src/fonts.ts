/**
 * Type is self-hosted: no third-party font request in the critical path, and the
 * page still renders correctly offline or behind a strict CSP.
 *
 * Marcellus (display) has one weight. Hanken Grotesk (text) is variable, so every
 * weight costs the same single file.
 */
import '@fontsource/marcellus'
import '@fontsource-variable/hanken-grotesk'
