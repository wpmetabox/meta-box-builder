<?php
/**
 * The cleanup deletes only posts: without this, field groups stay in the theme's mb-json folder.
 */

add_filter( 'mb_json_paths', '__return_empty_array' );
